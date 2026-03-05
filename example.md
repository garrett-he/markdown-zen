# Markdown View 示例

一个用来验证渲染能力的示例文档。

## 基础排版

**粗体**、*斜体*、~~删除线~~、`行内代码`、[外部链接](https://commonmark.org)。

- 普通列表项
- 带嵌套的列表
  - 第二层

1. 有序列表
2. 第二项

- [x] 已完成的任务
- [ ] 未完成的任务

> 引用块：简洁、克制、只读。

## 表格

| 特性 | 状态 | 说明 |
| :--- | :--: | ---: |
| GFM 表格 | ✅ | 原生支持 |
| 脚注 | ✅ | 见文末 [^1] |

## 代码

```rust
fn main() {
    let name = "markdown-view";
    println!("hello, {name}");
}
```

```mermaid
flowchart LR
    A[打开文件] --> B{解析 Markdown}
    B --> C[渲染正文]
    C --> D[按需加载增强]
    D --> E[公式 / 图表 / 高亮]
```

## 数学公式

行内公式：质能方程 $E = mc^2$，高斯积分 $\int_{-\infty}^{\infty} e^{-x^2}\,dx = \sqrt{\pi}$。

块级公式：

$$
\frac{d}{dx}\left(\int_0^x f(t)\,dt\right) = f(x)
$$

## 图片

![内联 SVG 示例](<data:image/svg+xml;charset=utf-8,%3Csvg xmlns='http://www.w3.org/2000/svg' width='240' height='60'%3E%3Crect width='240' height='60' rx='8' fill='%23f6f8fa'/%3E%3Ctext x='120' y='37' text-anchor='middle' font-family='sans-serif' font-size='16' fill='%236e7781'%3Elocal image%3C/text%3E%3C/svg%3E>)

[^1]: 脚注内容会显示在文档底部。
