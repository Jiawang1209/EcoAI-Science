const {createRequire}=require('node:module');
const req=createRequire('/tmp/ecoai-audit-20261101-package-local/mac-arm64/EcoAI-Science.app/Contents/Resources/app/package.json');
const z=req('zeromq'), socket=new z.Request(); socket.close();
const compat=req('zeromq/v5-compat'), legacySocket=compat.socket('dealer'); legacySocket.close();
const channel=req('enchannel-zmq-backend');
if(typeof channel.createMainChannel!=='function') throw new Error('missing createMainChannel');
console.log(JSON.stringify({electron:process.versions.electron,node:process.versions.node,napi:process.versions.napi,zmq:req.resolve('zeromq'),socket:'created and closed',v5CompatSocket:'created and closed',enchannel:req.resolve('enchannel-zmq-backend'),createMainChannel:typeof channel.createMainChannel}));
