<div align="center">

<img src="packaging/brand/ecoai-logo.png" width="225" alt="EcoAI-Science">

# EcoAI-Science v1.0.4

**An open-source desktop workbench for ecology, R, Python and AI agents.**

Read a paper, run an analysis, review the code and trace a figure back to its source files in one desktop project.

[简体中文](README.md) · [Website preview](website/) · [Download](https://github.com/Jiawang1209/EcoAI-Science/releases) · [Quick start](website/guide/quickstart-en.md) · [Handbook 中文](website/guide/index.md) · [Field example](website/guide/biomass.md) · [Example data](website/examples/biomass/)

</div>

![EcoAI-Science showing a research conversation, analysis files and a plot side by side](website/assets/workbench.png)

*EcoAI desktop with simulated grassland observations and a scripted reply. This guide may cover an upcoming version. Check Releases for available installers.*

## Check a result you can calculate by hand

1. [Install a desktop release](https://github.com/Jiawang1209/EcoAI-Science/releases) and connect a model. Start with a copy of the [two sample CSV files](website/examples/biomass/) in a new folder.
2. Open that folder as a project. Configure the interpreters you want to use, then check the working directory and tool permissions.
3. Ask EcoAI to analyze the files. Inspect the generated scripts and compare the results with the [reference outputs](website/examples/biomass/reference/).

> Read plots-a.csv with Python and plots-b.csv with R. For each group, report the number of valid and missing biomass measurements and the mean in g/m². Exclude NA, keep true zeros and save both scripts and both result tables without modifying the inputs.

Group A has **2 valid observations and a mean of 15 g/m²**. Group B has **4 valid observations and a mean of 21 g/m²**. If you get 10 for A, check whether the missing observation was counted in the denominator.

## Inside the workbench

| Task | How EcoAI helps |
| --- | --- |
| [Track a multi-step analysis](website/guide/goals.md) | Set a goal with `/goal`, define what counts as done and check the task list as the work progresses. |
| [Work with code](website/guide/ide.md) | Open a script beside the conversation, edit a selection and run it in a live R or Python kernel. Continue from the notebook while that kernel is running. |
| [Check a citation](website/guide/reading.md) | Select a passage in a PDF, bring the source and page into the conversation, and return to the original text to check the claim. |
| [Coordinate a team](website/guide/team.md) | Approve a plan, follow parallel workers and see review requests, revisions and the final summary in the original conversation. |
| [Keep a result](website/guide/results.md) | Inspect recorded inputs and execution details, save a file version and assemble scripts, figures and tables for handoff. |
| [Use a server](website/guide/remote.md) | Open an SSH project and use the interpreters and dependencies installed there. |

**Four-role research.** The Planner proposes one or two branches. The Orchestrator dispatches approved work. A Reviewer can return a branch to its Worker for revision. Roles can use the conversation model or different configured models. Isolated code execution for this workflow currently requires the macOS process sandbox.

## Setup and data handling

- Desktop packages are listed under [Releases](https://github.com/Jiawang1209/EcoAI-Science/releases). Check the assets and signing notes for your OS and processor. Desktop users do not need Node.js.
- For notebooks and the editor’s Run commands, install `ipykernel` in the selected Python environment or `IRkernel` in the selected R installation.
- The desktop app keeps local projects on your machine. Messages, attachments and tool outputs may reach the model provider or other services you choose. Review access before using restricted data.

## Working with ecological data

Before comparing plant communities, check plot area, sampling date, repeated measurements and the distinction between absence and missing data. Keep a copy of each field record. Use the [project guide](website/guide/projects.md) to separate raw tables from scripts and derived results.

## Run from source

Use Node.js 22.22.2+ on the 22.x line, 24.15.0+ on the 24.x line, or 26+.

```sh
git clone https://github.com/Jiawang1209/EcoAI-Science.git
cd EcoAI-Science
npm ci
npm run app
```

Use `npm run dev:mock` for an isolated session with a simulated model. Run `npm test` for automated checks and `npm run test:e2e` for desktop scenarios.

[Website and handbook source](website/README.md) · [CLI](docs/CLI.md) · [Skills](docs/skills.md) · [MCP](docs/mcp.md) · [Report an issue](https://github.com/Jiawang1209/EcoAI-Science/issues)

## Desktop and terminal tips

After onboarding, Home lists projects, recent conversations, and remote workspace addresses. Start a conversation, open or create a project, or enter the conversation/local terminal workspace. Returning Home and changing language preserve workspace state. In a remote conversation, open its terminal to share the original conversation, SSH connection, directory, and exported environment between Normal Shell and EcoAI mode. Returning to the conversation detaches the terminal presentation while active work continues; see [CLI usage](docs/CLI.md).

In Terminal mode, select **SSH** or run `ecoai ssh [server name]` in the local shell. Confirm a server, choose a directory in the new tab, then enter EcoAI mode to start a task in that shell.

New projects show the destination and optional research folder preview before creation. Existing folders are preserved and can be opened as projects. Home supports favorites, display names, and descriptions; descriptions stay out of AI context. Open project information from the workbench project menu to view its folder and recent conversations. Changing a display name does not rename the folder.

Use Settings → Kernels or the navigation guide to detect and explicitly select uv, pixi, Conda, Mamba, Node.js, npm, and Git. Detection does not save choices or install tools. Choices apply to AI local commands and new local terminals; existing terminals retain their environment. R/Python interpreter choices are separate and optional for chat; selecting Node.js preserves the bundled application runtime.

### Review code and figures

Choose Edit beside from a complete code block or Edit script from a preview. The side editor supports Python/R highlighting, indentation, local completion, search, folding, and wrapping. Execute a full draft or selection in the current conversation kernel without saving automatically. Saves detect external changes and keep conflicting drafts until you explicitly reload. Local and SSH scripts are supported; atomic remote replacement requires the server extension. Drafts remain within the current application window and are not promised across restarts.

Opening a script editor in a native conversation connects that script to the conversation. Each message carries the current full draft; selection handoff also identifies the selected range. Review an AI reply's diff before applying it to the original draft, with undo available. Save and run remain separate actions. Return from the conversation header after closing the editor, or end the connection from the editor. Changed drafts, expired requests, and mismatched languages block application.

Click a kernel PNG, JPEG, or SVG to enlarge it, switch between original size and fit to window, or export the original image. Script results include conversation figure history with navigation, a history list, and plotting code. Selecting an older figure pins it; selecting the latest resumes following new output. Conversation and Notebook images share the viewer.

### CLI and compatibility

Run `npm run build:cli` and `./bin/ecoai --help` to explore the CLI. External CLI or ACP agents need separate authentication. MLAI-science case search requires its own MCP service.

For compatibility, internal protocols, `.dawn` workspace directories, `DAWN_*` environment variables, and the original `dawn` command alias remain available. Packaged builds retain the existing data directory; rebranding does not automatically move or clear historical conversations or configuration. See the [CLI guide](docs/CLI.md) for configuration details.

## Current boundaries

- **A local workbench does not imply an offline model.** Network use depends on your selected models, retrieval services, and tools. What is sent depends on the task and tool calls.
- **Variables remain available across cells and sessions while their kernel keeps running.** Restoring in-memory variables after the application exits, a kernel stops, or the machine restarts is not guaranteed.
- **Tool permissions are not an operating-system sandbox.** Execution scope also depends on working directories, account permissions, and the tools involved.
- **API, external CLI, and ACP runtimes have different capabilities.** Built-in research plugins do not automatically give external runtimes the same tools.
- **Literature indexes are not full-text evidence.** OCR is not guaranteed for scanned PDFs. Metadata queries also do not mean that raw research data has been downloaded or analyzed.
- **Testing, provenance, and scientific validity require separate assessment.** Complete input provenance and artifact versioning are still being improved. Successful execution or file comparison does not replace a researcher's review of experimental design, statistical methods, and conclusions.

## Documentation

The linked guides are currently primarily in Chinese.

| Guide | Contents |
|---|---|
| [Literature review](docs/文献调研-怎么用.md) | Reading multiple papers, page-level evidence, and comparison tables |
| [Research literature](docs/科研文献-怎么用.md) | OpenAlex / Crossref search and saving record lists |
| [Research data](docs/科研数据-怎么用.md) | GEO / SRA / UniProt queries and saving results |
| [Cases and plotting](docs/照着文献画图-怎么装.md) | Configuring MLAI-science case retrieval |
| [CLI](docs/CLI.md) | Command-line Agent, configuration, and history recovery |
| [Packaging and releases](docs/打包与发布.md) | Packages, platform dependencies, and the release process |
| [Project conventions](CLAUDE.md) | Development entry points and verification rules |
| [Development history](docs/DEVELOPMENT_HISTORY.md) | Changes and verification records |

Some historical guides retain the DAWN name to preserve their original design and development context. The current project and full brand name is EcoAI-Science, shortened to EcoAI.

## Logo and brand assets

The project uses the EcoAI three-leaf logo supplied by the author and refined for use in the application. The full logo retains the three green leaves, gold arc, and EcoAI wordmark. Small icons inside the application use the leaf symbol, while the top bar displays the full name **EcoAI-Science**.

[Full logo (transparent PNG)](packaging/brand/ecoai-logo.png) · [Leaf symbol (transparent PNG)](packaging/brand/ecoai-mark.png) · [App icon](packaging/icon.png) · [Asset provenance and generation notes](packaging/brand/README.md)

## Technology and acknowledgments

EcoAI uses TypeScript / Node.js, Electron, React / Vite, SQLite, the Jupyter protocol, SSH, and MCP. Its model and Agent capabilities build on the [pi](https://github.com/earendil-works/pi) runtime dependencies.

Thanks to [DAWN-Science](https://github.com/Jiawang1209/DAWN-Science) for its code and design foundation. As its sister product for ecological research, EcoAI preserves attribution, prior contributions, and development history. See [design references](docs/REFERENCES.md) for other influences.

## License

[AGPL-3.0-or-later](LICENSE). Preserve the original copyright, license, and attribution when using, modifying, or distributing the project, and comply with the applicable open-source obligations.
