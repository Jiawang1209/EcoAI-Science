import {
  clampThinkingLevel, getSupportedThinkingLevels, normalizeContext,
  type Api, type Model, type SimpleStreamOptions, type TranscriptContext,
} from '@earendil-works/pi-ai'
import type {AgentSession} from '@earendil-works/pi-coding-agent'

// An affirmative "好" or "继续" can authorize a pending action. Only match
// self-contained conversation, never infer intent from prompt length alone.
export function isQuickChat(text: string): boolean {
  const line = text.trim()
  if (line.length > 80 || /[\r\n]/.test(line)) return false
  if (/^(?:你好呀?|您好|早上好|晚上好|在吗|谢谢你?|多谢|辛苦了|你是谁|你是什么模型|hi|hello|thanks|thank you|who are you)[呀啊吗]?[！!。.？?～~]*$/i.test(line)) return true
  if (/分析|研究|科研|数据|论文|文献|实验|模型|回归|统计|显著|验证|检验|计算|公式|推导|代码|程序|文件|目录|路径|项目|搜索|查询|检查|查看|读|写|运行|执行|操作|调用|修改|删除|生成|保存|画|图|测试|评估|风险|安全|思考|仔细|详细|帮|请|能否|需要你/.test(line)) return false
  if (/^(?:你怎么看|你觉得呢|(?:这样|这么做|这个方案)(?:可以|合适|合理|可行)吗)[？?。!！]*$/.test(line)) return true
  return /^(?:是的[，, ]*)?(?:所以)?(?:我(?:想|打算|准备)?[\u4e00-\u9fff]{1,24}[，, ]+)?(?:你觉得|你认为)(?:这样|这么做|这个(?:方案|想法|做法|建议|设置|限制)?)?(?:(?:可以|合适|合理|可行|好|妥当|有道理)吗|怎么样|如何)[？?。!！]*$/.test(line)
}

// Project one request before provider encoding. The SDK owns each protocol's
// thinking flags, tool history, cache controls and message representation.
export function quickRequest(model: Model<Api>, context: TranscriptContext, options: SimpleStreamOptions = {}, source?: AgentSession['messages']) {
  const last = context.messages.at(-1)
  if (last?.role !== 'user') return
  // Pi encodes hidden model changes as user messages. Match their original
  // metadata, never a prefix in untrusted text. Keep the notices on the wire.
  // The terminal folds system updates into the initial prompt, so their
  // positions in the native transcript and the outgoing request may differ.
  let offset = 2
  for (let i = 2; ; i++) {
    const prior = context.messages.at(-i)
    if (prior?.role !== 'user') break
    while (source?.at(-offset)?.role === 'system') offset++
    const original = source?.at(-offset++)
    if (original?.role !== 'custom' || original.customType !== 'dawn-model-change' ||
        original.display !== false || original.timestamp !== prior.timestamp ||
        typeof prior.content === 'string' || prior.content.length !== 1 ||
        prior.content[0]?.type !== 'text' || prior.content[0].text !== original.content) return
  }
  const content = last.content
  const text = typeof content === 'string' ? content :
    content.length === 1 && content[0]?.type === 'text' ? content[0].text : undefined
  if (!text || !isQuickChat(text)) return

  const lowest = getSupportedThinkingLevels(model)[0]
  if (!lowest) return
  const next = {...options}
  if (lowest === 'off') delete next.reasoning
  else next.reasoning = lowest
  const messages = context.messages.map(message => {
    if (message.role !== 'system') return message
    const {toolsAdded, toolsRemoved, ...prompt} = message
    return prompt
  })
  return {context: normalizeContext({messages}), options: next}
}

const labels: Record<AgentSession['thinkingLevel'], string> = {
  off: '关闭', minimal: '最少', low: '低', medium: '中', high: '高', xhigh: '更高', max: '最高',
}

export function responsePolicy(session: AgentSession, localChat: boolean, requiresTools: () => boolean) {
  const {agent, settingsManager} = session
  const stream = agent.streamFunction
  const defaultLevel = (model: Model<Api>) =>
    clampThinkingLevel(model, settingsManager.getDefaultThinkingLevel() ?? 'medium')
  const automatic = () => {
    const model = session.model
    if (!localChat || !model) return false
    if (!model.reasoning) return true
    return !settingsManager.getModelThinkingLevel(model.provider, model.id) &&
      session.thinkingLevel === defaultLevel(model)
  }
  let eligible = false

  agent.streamFunction = (model, context, options) => {
    const first = eligible
    eligible = false
    const quick = first ? quickRequest(model, context, options, session.messages) : undefined
    if (!quick || requiresTools()) return stream(model, context, options)
    return stream(model, quick.context, automatic() ? quick.options : options)
  }

  return {
    begin(plain: boolean) {
      eligible = plain && localChat
    },
    modelChanged() {
      // The SDK can inherit the previous model's level when there is no saved default.
      const model = session.model
      if (localChat && model?.reasoning && !settingsManager.getModelThinkingLevel(model.provider, model.id)) {
        session.setThinkingLevel(defaultLevel(model))
      }
    },
    options() {
      const items = session.getAvailableThinkingLevels().map(value => ({value: String(value), name: labels[value]}))
      if (localChat) items.unshift({value: 'auto', name: '自动'})
      return {
        current: automatic() ? 'auto' : session.thinkingLevel,
        options: items,
        description: localChat ? '自动模式下，简短闲聊优先快速回答，分析和工具任务保留正常推理。' : '推理强度越高，通常耗时越长。',
      }
    },
    async select(value: string) {
      const model = session.model
      const level = session.getAvailableThinkingLevels().find(item => item === value)
      if (!session.supportsThinking() || !model || (!level && !(localChat && value === 'auto'))) {
        throw new Error('当前模型不支持该推理强度')
      }
      if (localChat) {
        if (level) settingsManager.setModelThinkingLevel(model.provider, model.id, level)
        else settingsManager.removeModelThinkingLevel(model.provider, model.id)
      }
      session.setThinkingLevel(level ?? defaultLevel(model))
      if (localChat) {
        await settingsManager.flush()
        if (settingsManager.drainErrors().length) throw new Error('未能保存推理强度，请重试')
      }
    },
  }
}
