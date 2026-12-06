/**
 * 清理生成的 HTML 里无效的 <link rel="preconnect"/>（无 href）
 *
 * 背景：Butterfly 主题在 head 模板里会输出一个空的 preconnect 占位标签，
 * 浏览器会忽略它，但它是无效 HTML、也会被 Lighthouse / 结构化校验标记。
 * 这里在 after_generate 阶段对 public/ 下的 HTML 做一次纯字符串清理，
 * 不改主题源码，主题升级也不会丢失。
 */

const fs = require('fs')
const path = require('path')

const EMPTY_PRECONNECT = /<link\s+rel=["']preconnect["']\s*\/?>/gi

function walk(dir, visit) {
  let entries
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true })
  } catch (e) {
    return
  }
  for (const entry of entries) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      walk(full, visit)
    } else if (entry.name.endsWith('.html')) {
      visit(full)
    }
  }
}

hexo.extend.filter.register('after_generate', function () {
  const publicDir = path.join(hexo.base_dir, 'public')
  let files = 0
  let tags = 0

  walk(publicDir, function (file) {
    const html = fs.readFileSync(file, 'utf8')
    if (!EMPTY_PRECONNECT.test(html)) return
    EMPTY_PRECONNECT.lastIndex = 0
    const matches = html.match(EMPTY_PRECONNECT) || []
    const cleaned = html.replace(EMPTY_PRECONNECT, '')
    fs.writeFileSync(file, cleaned, 'utf8')
    files += 1
    tags += matches.length
  })

  if (tags) {
    hexo.log.info(`[clean-preconnect] 清理 ${tags} 个空 preconnect 标签（${files} 个 HTML 文件）`)
  }
})
