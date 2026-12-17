# 游戏图鉴素材

这些本地缩略图供《崩坏：星穹铁道》配队计算器展示角色、技能、装备和属性。游戏名称、美术及角色设计等权利归米哈游及相应权利人所有，本工具为非官方玩家工具。

- 上游为 [Mar-7th/StarRailRes](https://github.com/Mar-7th/StarRailRes)，资源目录包括 [icon](https://github.com/Mar-7th/StarRailRes/tree/master/icon) 和 [image](https://github.com/Mar-7th/StarRailRes/tree/master/image)。[版本记录](https://raw.githubusercontent.com/Mar-7th/StarRailRes/master/info.json) 为 4.7.0，获取日期为 2026-12-12。
- 仓库的 [AGPL-3.0 许可证](https://github.com/Mar-7th/StarRailRes/blob/master/LICENSE) 另存于 ../../LICENSE。游戏素材的权利归原权利人所有。
- 处理由 Node.js、sharp 完成，保留原始宽高比及透明通道，压缩为 WebP。文件名采用角色、光锥、套装、命途、属性或技能在上游中文索引中的 ID。多个技能共享同一图标时，按各自的 ID 分别提供文件。
- 头像来自 icon/character，半身像来自 image/character_preview，默认队伍的完整立绘来自 image/character_portrait，光锥来自 image/light_cone_preview。其余图标沿用对应索引的 icon 字段。manifest.json 逐项列出来源路径、大小、像素尺寸与 SHA-256。
- 重新生成时，用 Node.js 22 或更新版本、sharp 和网站根目录的 data/raw 下的原始中文索引。运行 node all.cjs 并将标准输出保存为 log.txt，若有遗漏再运行 node retry.cjs。运行 node convert.cjs 转码并运行 node verify.cjs 检查全部图片。上游 master 分支持续变化，更新前应核对索引版本。

需要重新生成原始图鉴缩略图时，在此目录安装 sharp 后按上述顺序运行脚本。转换完成后将 out/ 除 splash/ 外的各个文件夹复制到网站根目录的 assets/，再运行根目录 build.cjs。splash/ 中四幅大图是备选图，网页未引用，也未随站点分发。已附带站点运行所需的缩略图，无需重新下载。
