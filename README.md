# PS 接单报价

公开页使用 index.html、pricing.js 和 receipt.js。制作阶段由接单人单独执行，网站不调用 GPT 制作图片，不读取账号额度。客户的报价历史仅在其浏览器内保存。

## 运行与测试

打开 index.html 可离线估算。使用 Node.js 22 或更新版本执行 `node --test tests/*.test.js`。测试不访问收费 API。Vercel 生产环境使用 main 分支。

## 启用 DeepSeek 复核

在 Vercel 项目的 Production 环境设置 DEEPSEEK_API_KEY，重新部署。可选 DEEPSEEK_MODEL，默认 deepseek-flash。密钥仅由服务端函数使用。GET /api/estimate 只返回是否配置密钥，不能证明余额或模型可用。部署后勾选复核并生成一条非敏感示例，查看报价单下方的判定来源。

客户勾选后，仅在生成报价单时提交 description 和 detailRequirements。请求不带旧记录、账号额度、客户的参考图或密钥。后端固定系统提示，要求每个标签绑定原文，校验白名单、文本长度、重复项及完成状态。任何异常回退到本地规则。单实例限制每地址每分钟 8 次，不是全局预算保护。公开启用前可在 Vercel Firewall 设置 /api/estimate 限流并在模型供应商侧控制预算。

## 定价

学生报价按课程交付组合分为 15、20、25 元，高要求竞赛 30 元。普通报价由 pricing.js 统一计算六维分、边界加档和按服务范围设置的最低档。模型仅补充工序，不接受模型报价。已有素材、生成量、返修、交付格式等以结构化选项为基础，原文提到的额外交付一并列出。客户应核对清单和预估价。精确规则以 pricing.js 和 tests/quote.test.js 为准。额度测算与订单日志只保留在本机，不提交至 Git 仓库。
## 识别附件

attachments.js 在本机处理拍照、拖放、粘贴和预览。只有点击分析才单独调用 /api/analyze，发送附件用途、图片的压缩副本、文档内容和两栏需求。识别结果可编辑，确认后才合并进表单。只有标记为原图的照片会在确认时提高最低素材张数。附件不进入浏览器报价记录，已填入的文字会随报价保存在当前浏览器。未配置密钥时仍支持本机预览、快捷选择和导入 UTF-8 文本。

最多 4 份附件，图片每份 20 MB 以内，JPG、PNG 或 WebP。PDF、DOC(X)、PPT(X) 最多 2 份，每份不超过 2 MB。压缩后图片与办公文档总量约 2.8 MB，TXT 每份 12000 字以内。超限时改传关键页。前端不会自动把文件传给商家，正式下单另发原件。

使用相同 DEEPSEEK_API_KEY，视觉模型环境变量为 DEEPSEEK_VISION_MODEL，默认 deepseek-flash。图片使用内联 JPEG，办公文档使用 rich_layout_recognition，上传时请求 1 小时过期，分析结束请求删除。详见 [视觉接口](https://api-docs.deepseek.com/guides/vision/) 和 [文件接口](https://api-docs.deepseek.com/guides/files_api/)。分析接口当前每地址每实例每分钟 5 次，启用计费前建议配置平台级限流和预算告警。
