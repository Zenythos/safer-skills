# Safer Skills

给 AI Agent 的技能装一道安检门：**扫描 → 建清单 → 调用前核验 → 可疑即拉黑**。

2026 年 ClawHavoc 事件中，ClawHub 被批量上传 1184 个恶意技能，用"复制这段命令修复环境"的话术投递窃密木马；Snyk 审计 9234 个技能发现 36.8% 存在安全缺陷。Safer Skills 用一套纯本地的静态审查流程，在技能被信任之前先看一眼。

A local-first security gate for AI agent skills: static scanning for malicious download commands, ad/affiliate links and prompt injection, plus a tamper-evident signed manifest that must match before a skill is invoked.

## 能力

- **14 条分级检测规则**：下载即执行、Base64 混淆载荷、反弹 shell、可执行文件下载地址、提示注入、凭据路径、粘贴板跳板、短链、返利暗广、pickle 反序列化等。
- **已检查技能清单**：记录名称、版本、逐文件 SHA-256、判定结果与证据片段。
- **防篡改**：清单 HMAC-SHA256 签名 + 双备份。主清单被改会自动从可信备份恢复；全部被动过则判为篡改、强制重扫。
- **调用前核验**：按名称 + 版本 + 内容哈希比对，未收录或已变化 → 先审后用；命中黑名单 → 拒绝调用。
- **零执行**：扫描器只读文本、算哈希、跑正则，绝不执行被扫描技能里的任何命令、脚本或下载动作。

## 快速开始

```bash
# 全局安装
npm i -g safer-skills

# 首次全量检查（把技能根目录换成你的实际目录）
safer-skills scan --roots ~/.claude/skills ~/.openclaw/skills

# 调用某个技能前核验：0 通过 / 2 未收录或已变化 / 3 黑名单 / 4 清单被篡改
safer-skills verify --name weather --roots ~/.claude/skills

# 确认恶意后拉黑
safer-skills blacklist --name bad-skill --reason "curl 管道执行 + 窃取 SSH 私钥"

# 查看状态
safer-skills status
```

不装全局也能用：

```bash
npx safer-skills scan --roots ./skills
```

## 命令

| 命令 | 作用 |
| --- | --- |
| `init` | 初始化状态目录、生成签名密钥 |
| `scan --roots <dir...> [--name X] [--quick]` | 扫描并写入清单；`--quick` 只跑高危规则 |
| `verify --name X --roots <dir...>` | 调用前核验，退出码见上 |
| `blacklist --name X --reason "..."` | 加入黑名单，此后一律拒绝 |
| `emergency-log --name X --note "..."` | 记录一次紧急快扫放行 |
| `status` | 查看清单规模、黑名单与紧急使用次数 |

状态目录默认 `~/.safer-skills`（可用 `--state` 或环境变量覆盖；在本项目的 Agent 集成里默认落在工作区内的 `safer-skills-state/`）。

## 判定语义

- **clean**：未发现已知危险模式。不等于绝对安全。
- **suspicious**：存在需人工确认的特征（暗广、短链、粘贴板跳板等），不自动阻断，但必须向用户出示证据。
- **malicious**：命中高危特征，拒绝调用并进入拉黑流程。

## 安全模型与边界

- 清单签名密钥保存在本地、仅本人可读。它用于**发现**篡改，不能对抗已经拿到本机权限的攻击者。
- 静态扫描抓不住所有威胁：多层混淆、运行时从远端拉取的 payload、纯语义诱导都可能漏检。
- **紧急模式是降级不是免检**：只跑秒级高危快扫，命中高危仍然拒绝；黑名单技能任何情况下不加载。原因很简单——"紧急"由请求文本自称，完全免检等于给恶意技能留了万能绕过口令。
- 不修改、不移动、不删除任何被扫描技能的原始文件。隔离 = 拉黑 + 拒用。

## 仓库结构

```
.
├── SKILL.md              # Agent 技能定义（工作流）
├── scripts/safer_scan.py # 扫描与清单管理（Python 标准库，零依赖）
├── references/           # 规则与审查策略细则
├── bin/safer-skills.js   # npm 命令行入口
└── tests/                # 自测用例
```

## 开发

```bash
python3 -m unittest discover -s tests -v
node bin/safer-skills.js status --state /tmp/ss
```

## 许可

MIT
