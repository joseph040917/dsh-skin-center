# dsh-skin-center

DeepSeek Harness 皮肤中心插件（参考 [Codex Dream Skin](https://github.com/Fei-Away/Codex-Dream-Skin)）。常驻安装版：重启自动加载，无需动态激活。

## 功能

- **设置 → 皮肤中心**（设置导航最底部）：6 套内置 CSS 动态皮肤（极光/深海/樱粉/星夜/赛博/落日，背景动画 + 面板毛玻璃 + 品牌色跟随），单击/双击应用，一键恢复默认
- **`/background <路径>`** 命令：加载本地背景，对话内显示结果卡片（缩略图/视频 + 大小 + 保存按钮）
- 格式：图片 png/jpg/webp/**gif（动图）**/avif/bmp/svg（≤12 MB）；视频 mp4/m4v/webm/mov（≤30 MB，静音循环）；http(s) 地址
- **我的背景**：保存常用背景（卡片缩略图、点击即用、悬停移除、同路径去重），持久化在浏览器 localStorage（key `dsh.skincenter.saved.v1`，只存路径）
- 缩略图点击 → 全屏灯箱预览（视频带控制条）

## 架构

一个包、一行组合：

| 文件 | 运行位置 | 职责 |
|---|---|---|
| `lib/host.js` | 宿主进程（node half） | 注册 `/background` 命令 + HTTP 路由 `/skin-center/info`（校验文件并颁发 media URL）与 `/skin-center/media/<token>`（字节直出，支持 Range） |
| `lib/client.js` | 浏览器（browser half） | 全部 UI：设置页、壁纸/视频渲染、命令卡片、灯箱、保存列表 |

图片/视频通过同源 HTTP 直出，不走 base64/RPC——大视频也能边下边播。免构建：`lib/*` 即为最终产物，安装方无需任何编译步骤。

## 安装（给使用方）

1. 把包装进启动 `dsh` 的部署目录：
   ```sh
   npm i dsh-skin-center
   # 或本地路径 / git 依赖：
   npm i file:../dsh-skin-center
   ```
2. 在部署 profile 的组合补丁里加一行（Web 部署通常为 `profiles/web/cordis.patch.yml`，没有就新建）：
   ```yaml
   - insert:
       - id: skin-center
         name: 'dsh-skin-center'
   ```
   （完整片段见 `cordis.patch.snippet.yml`）
3. 重启 `dsh web`，打开设置即可看到「皮肤中心」。

卸载 = 删掉那一行 + `npm rm dsh-skin-center`。

## 发布（给作者）

```sh
cd dsh-skin-center
npm login          # 需要 npm 账号
npm publish        # 发布后别人 npm i dsh-skin-center 即可
```

不发布 npm 也可以：把仓库推到 GitHub，使用者用 `npm i github:<你>/dsh-skin-center` 安装。

## 兼容性说明

- 依赖部署宿主提供：`commands`、`webServer`、`fs` 服务（标准 web profile 都自带）
- 客户端注入顺序依赖声明在 `package.json` 的 `dsh.client.inject`（标准 web 客户端组件列表）
- **安全提示**：`/skin-center` 路由会按浏览器请求读取服务器本地文件（仅限已声明 MIME、限大小、最近 3 份缓存）。请只在受信任的本地/内网部署使用，不要把端口暴露到公网。
- 与动态插件版共用同一个 localStorage key，此前保存的「我的背景」列表会自动延续。

## 目录

```
dsh-skin-center/
├── package.json                # dsh.client 声明 + 入口
├── lib/host.js                 # node half（ESM，宿主加载）
├── lib/client.js               # browser half（__ModuleLoader__ 模块，免构建）
├── cordis.patch.snippet.yml    # 安装方复制的组合行
└── README.md
```
