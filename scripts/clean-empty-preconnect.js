/**
 * 清理生成的 HTML 里无效的 <link rel="preconnect"/>（无 href）
 *
 * 背景：Butterfly 主题在 head 模板里会输出一个空的 preconnect 占位标签，
 * 浏览器会忽略它，但它是无效 HTML、也会被 Lighthouse / 结构化校验标记。
 * 这里在渲染阶段直接改写 HTML 字符串，不改主题源码，主题升级也不会丢失。
 *
 * 注意：用 after_render:html 而非 after_generate，后者在 Workers Builds
 * 的构建流程里对 public/ 的写回不会进入最终产物。
 */

const EMPTY_PRECONNECT = /<link\s+rel=["']preconnect["']\s*\/?>/gi

hexo.extend.filter.register('after_render:html', function (html) {
  if (!EMPTY_PRECONNECT.test(html)) return html
  EMPTY_PRECONNECT.lastIndex = 0
  const cleaned = html.replace(EMPTY_PRECONNECT, '')
  // 计数仅在构建日志可见，不改变输出
  hexo.log.info('[clean-preconnect] 已移除空 preconnect 标签')
  return cleaned
})
