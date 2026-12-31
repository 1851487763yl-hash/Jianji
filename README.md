# 简记 · Jianji

一款把账本留在本机的个人记账应用。支持 Android 和浏览器，日常记账无需注册。

**[下载安卓版 8.16.0](https://github.com/1851487763yl-hash/Jianji/releases/download/v8.16.0/Jianji-8.16.0.apk)**　·　[版本与校验文件](https://github.com/1851487763yl-hash/Jianji/releases/tag/v8.16.0)　·　[更新日志](CHANGELOG.md)

## 界面预览

以下截图使用示例账本，依次为概览、记账和月度报告。

<p><img src="docs/home.png" width="31%" alt="概览"> <img src="docs/entry.png" width="31%" alt="记账"> <img src="docs/report.png" width="31%" alt="月度报告"> </p>

## 可以做什么

- 直接用计算器记下收支，按日期查看流水，按商家或金额搜索。
- 管理多个账户、转账、订阅扣费和分次报销。
- 在本机识别账单截图，核对金额和日期后再保存。
- 导出 JSON 备份，导入支持的 Excel 97–2003 格式账单。

## 开始使用

**Android 8.0 及以上**　下载 APK 后安装。升级或换机前先导出备份。8.16.0 沿用 8.14.9 的应用标识和签名，与 8.14.6 的账本彼此独立。恢复 JSON 会替换当前账本。

**网页版**　下载并解压 [完整源码](https://github.com/1851487763yl-hash/Jianji/archive/refs/tags/v8.16.0.zip)，在解压目录运行以下命令。

```sh
python -m http.server 8000 --bind 127.0.0.1 --directory assets
```

用浏览器打开 [示例账本](http://127.0.0.1:8000/?book=demo) 试用，或切换到 [我的账本](http://127.0.0.1:8000/?book=mine) 正式记录。示例数据只在当前标签页保留。清除浏览器数据或卸载应用可能导致账单丢失，请定期备份。

## 隐私和权限

Android 版不申请互联网权限。通知记账可选，开启后系统会授予范围较广的通知访问权。简记在本机处理部分支付宝、微信支付的付款和退款通知，建议先选择逐笔确认。手动记账无需此权限。

反馈问题时请使用示例数据，避免把个人账单、支付截图、备份或密钥发到公开讨论区。

## 源码和素材

[网页界面](assets/) · [Android 原生代码](java/) · [测试](tests/) · [构建说明](BUILD.md)。发行签名私钥不随源码分发，自行构建需使用自己的签名配置并相应调整 run.sh 的发行证书检查。

第三方图标与 OCR 组件保留各自许可和署名，详见应用内「关于」及源码包中的 assets/icons 和 assets/ocr。品牌标识归各自权利人所有。

## 许可证

简记自有代码（含 v8.16.0）采用 [GNU GPL 第 3 版](LICENSE)（GPL-3.0-only）。分发修改后的程序时，请保留许可与版权声明、说明改动，并按 GPLv3 提供对应源码。仅供个人使用的修改无需公开。

第三方组件、图标、商标和 OCR 数据按各自条款使用。相关说明见应用内「关于」、[银行图标许可](assets/icons/bank/LICENSE.txt)、[品牌素材来源](assets/icons/local/sources.json) 和 [OCR 许可](assets/ocr/LICENSE.txt)。
