8.16.0 为正式版，沿用 8.14.9 安装标识和签名。与 8.14.6 账本隔离。恢复 JSON 会替换当前数据。
用 JJ_SDK 指向含 android-15 构建工具、android-35/android.jar、ecj.jar 的目录，JJ_STORE 与 JJ_PASS_FILE 分别指向原签名库和密码文件，运行 bash run.sh release。签名材料不随源码分发。生产证书 SHA-256 由 run.sh 复核。
