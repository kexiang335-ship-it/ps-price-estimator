# PS 接单报价

公开页使用 index.html、pricing.js 和 receipt.js。制作阶段由接单人单独执行，网站不调用 GPT 制作图片，不读取账号额度。客户的报价历史仅在其浏览器内保存。

## 运行与测试

打开 index.html 可离线估算。使用 Node.js 22 或更新版本执行 `node --test tests/quote.test.js`。测试不访问收费 API。Vercel 生产环境使用 main 分支。

## 启用 DeepSeek 复核

在 Vercel 项目的 Production 环境设置 DEEPSEEK_API_KEY，重新部署。可选 DEEPSEEK_MODEL，默认 deepseek-flash。密钥仅供 api/estimate.js 使用。GET /api/estimate 只返回是否配置密钥，不能证明余额或模型可用。部署后勾选复核并生成一条非敏感示例，查看报价单下方的判定来源。

客户勾选后，仅在生成报价单时提交 description 和 detailRequirements。请求不带旧记录、账号额度、客户的参考图或密钥。后端固定系统提示，要求每个标签绑定原文，校验白名单、文本长度、重复项及完成状态。任何异常回退到本地规则。单实例限制每地址每分钟 8 次，不是全局预算保护。公开启用前可在 Vercel Firewall 设置 /api/estimate 限流并在模型供应商侧控制预算。

## 定价

学生报价按课程交付组合分为 15、20、25 元，高要求竞赛 30 元。普通报价由 pricing.js 统一计算六维分、边界加档和按服务范围设置的最低档。模型仅补充工序，不接受模型报价。已有素材、生成量、返修、交付格式等以结构化选项为基础，原文提到的额外交付一并列出。客户应核对清单和预估价。精确规则以 pricing.js 和 tests/quote.test.js 为准。额度测算与订单日志只保留在本机，不提交至 Git 仓库。
