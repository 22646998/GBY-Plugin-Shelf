# GBY-Plugin Shelf · 插件快捷栏

把常用的 Sketch 插件放在画布旁。打开 [GBY-世界Logo](https://github.com/22646998/GBY-World-Logo)、GBY-Jelly 或 GBY-China Logo 时，快捷栏会贴在面板左侧，点击对应图标可展开或收起面板。

**[下载 GBY-Plugin Shelf v0.2.14（ZIP）](https://github.com/22646998/GBY-Plugin-Shelf/releases/download/v0.2.14/GBY-Plugin-Shelf-0.2.14.zip)**　·　适用于 macOS 上的 Sketch

![GBY-Plugin Shelf · 插件快捷栏面板与示例](preview.png)

**支持二次编辑。** 快捷栏的排列可以随时更改。拖动图标重新排序，安装或停用插件后可刷新列表。仓库也提供快捷栏界面和逻辑源码。

## 安装

1. 下载上方的 ZIP 文件并解压。
2. 双击 `GBY-Plugin Shelf.sketchplugin`，在 Sketch 中确认安装。
3. 打开 Sketch 的「插件」菜单，选择「GBY-Plugin Shelf」中的「显示或关闭插件栏」。

选择「插件 → GBY-Plugin Shelf → 关闭插件栏及所有 GBY 面板」可一次关闭快捷栏与全部 GBY 工具面板，包括已收起的面板。切换关闭快捷栏也有相同效果。保留随 Sketch 启动的偏好，设计稿和第三方插件窗口保持打开。

## 版本更新

0.2.14 增加对 GBY-世界Logo 的单击展开、收起和统一关闭支持。插件需单独安装。

从 v0.2.10 起，Sketch 会根据[版本信息](appcast.json)检查更新，并在有新版时提示安装。使用早期版本的用户，请先手动安装一次本页的 ZIP。

## 使用

1. 打开快捷栏后，可以看到当前已启用且有菜单命令的插件。
2. 单击图标调用插件，拖动图标调整顺序。点击底部的更多按钮可管理插件。
3. 第三方插件按自身方式打开。只有一个可用命令时直接执行，有多个命令时显示菜单。仅提供后台操作、没有菜单入口的插件不会显示在快捷栏。
4. 安装新插件后可在菜单中刷新列表。预览展示了与 GBY-Chart 搭配使用的效果，图表插件需单独安装。

## 资源说明

快捷栏会读取已安装的插件。截图中的其他工具都需要单独安装。

## 从源码构建

插件源码可二次编辑。修改后可自行重新打包。插件图标的[矢量源文件](icon.svg)和 [128 × 128 PNG](icon.png) 也在仓库内。

[main.js](main.js) 负责与 Sketch 通信，[rail.html](rail.html) 是插件界面，[manifest.json](manifest.json) 定义菜单和命令。

下载完整仓库后，在仓库目录下运行以下命令。构建脚本只使用 Python 3 标准库。

```sh
python3 build.py
```

生成的安装包位于 `dist/GBY-Plugin-Shelf-0.2.14.zip`。

构建时还会生成 dist/appcast.json。发布新版时，先将 ZIP 上传到对应的 GitHub Release，再用构建生成的 JSON 更新仓库根目录的 appcast.json。如果在自己的仓库发布，请同时修改 manifest.json 中的 homepage 和 appcast 地址。
