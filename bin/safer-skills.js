#!/usr/bin/env node
"use strict";

// npm 命令行入口：转交给 Python 扫描器，透传参数与退出码。
const { spawnSync } = require("child_process");
const path = require("path");

const script = path.join(__dirname, "..", "scripts", "safer_scan.py");
const python = process.env.SAFER_SKILLS_PYTHON || process.env.PYTHON || "python3";

const result = spawnSync(python, [script, ...process.argv.slice(2)], {
  stdio: "inherit",
});

if (result.error) {
  console.error(
    "[safer-skills] 未找到 Python 解释器，请安装 python3 或设置 SAFER_SKILLS_PYTHON。"
  );
  process.exit(1);
}
process.exit(result.status === null ? 1 : result.status);