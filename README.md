# Koichi Calculus Lab · 微积分交互几何实验集

本仓库收录我在自学 *George F. Simmons《Calculus With Analytic Geometry》* 及后续数理与统计探索过程中，编写的**纯前端可交互数学曲线与几何推导可视化实验**（零框架依赖，原生 HTML5 Canvas 2D + KaTeX，支持浅色 / 深色模式与手机端自适应）。

> 完整零基础分步推导、词源典故与互动文章见个人网站：[koichi.com.cn](https://koichi.com.cn)

## 已收录交互实验

| 主题 | 核心方程 | 对应章节 | 交互演示入口 | 完整讲解文章 |
|---|---|---|---|---|
| **笛卡尔叶形线** (*Folium of Descartes*) | $x^3 + y^3 = 3axy$ | §17.1 第 16 题 | [demos/folium-of-descartes/index.html](demos/folium-of-descartes/index.html) | [阅读文章](https://koichi.com.cn/archives/1798131822581) |
| **阿涅西箕舌线** (*Witch of Agnesi*) | $y = \frac{8a^3}{x^2 + 4a^2}$ | §17.1 第 14 题 | [demos/witch-of-agnesi/index.html](demos/witch-of-agnesi/index.html) | [阅读文章](https://koichi.com.cn/archives/1797703132048) |
| **正割与正切画双曲线** (*Hyperbola by Sec & Tan*) | $x = \sec t,\ y = \tan t$ | §17.1 第 7 题 | [demos/hyperbola-sec-tan/index.html](demos/hyperbola-sec-tan/index.html) | [阅读文章](https://koichi.com.cn/archives/1797689058332) |

## 本地运行

无需安装任何依赖，克隆后直接用浏览器打开根目录 `index.html`，或在仓库根目录启动静态服务：

```bash
python -m http.server 8000
```

随后访问 `http://localhost:8000` 即可体验全部交互动图。

## 后续路线

随着学习持续推进，本仓库将逐步扩充：
- 参数方程、极坐标与经典平面曲线交互演示；
- 多变量微积分、线性代数与概率统计可视化实验；
- Python 符号验算与统计建模小项目。

## 许可协议

本仓库内全部原创代码与交互图形采用 [MIT License](LICENSE) 开源（不包含任何原书扫描图或第三方版权素材）。
