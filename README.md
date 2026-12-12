# 星环竞速 · Orbit Rush

[开始游戏](https://awaity.github.io/orbit-rush/)

驾驶飞船穿过 24 座星门，在行星、星云和黑洞之间完成两圈竞速。对手会独立推进。通过门心能获得更多推进能量并修复船体；漏掉一座星门会损失 25 点耐久，耗尽后比赛结束。雷达上的亮点表示下一座星门相对于船头的方向。

| 操作 | 电脑 | 手机 / 平板 |
| --- | --- | --- |
| 转向 | WASD、方向键，或按住视窗拖动 | 左摇杆或拖动视窗 |
| 推进 / 减速 | 长按空格或 Shift / B | 右侧双箭头 / 仪表按钮 |
| 切换驾驶舱与追尾视角 | C 或相机按钮 | 相机按钮 |
| 暂停 / 静音 | P、Esc / M | 右上角控件 |

## 开发与发布

独立 Vue 3 + TypeScript 7 + Vite 8 + Three.js 项目。需要 Node.js 22.18+、pnpm 11.23、支持 WebGL 2 的浏览器。为兼容 Vue 模板检查器，`tools` 仅在检查 `.vue` 时使用独立的 TypeScript 6，主工程与游戏检查使用 TypeScript 7。

```sh
pnpm install --frozen-lockfile
pnpm dev
pnpm test
pnpm build
pnpm exec playwright install --with-deps chromium
pnpm smoke
```

`pnpm smoke` 会预览构建结果，在桌面、手机竖屏和横屏下验证渲染、转向、推进、视角、暂停与重开，并保存截图到 `test-results/`。`pnpm deploy` 将 `dist/` 发布到 `origin` 的 `gh-pages` 分支。GitHub Pages 源为该分支根目录。

驾驶舱和飞船贴图由项目提供的 `game1.gif` 分层处理，行星纹理通过噪声生成。游戏中不播放 GIF。最佳用时和静音偏好只存放于浏览器本地。
