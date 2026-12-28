# 全球碳收支：陆地与海洋碳汇的年际变化
import matplotlib.pyplot as plt
import numpy as np
from sklearn.decomposition import PCA
from sklearn.preprocessing import StandardScaler

# 原始数据按年排列，五项通量均为 GtC/yr，碳汇正值表示吸收。
data = np.loadtxt("carbon-budget.csv", delimiter=",", skiprows=1)
if (data.shape != (66, 6) or not np.isfinite(data).all()
        or not np.array_equal(data[:, 0], np.arange(1959, 2025))):
    raise ValueError("请核对 1959–2024 年各列是否连续、完整")

# 一阶差分减弱共同长期趋势的影响。1960 年代表 1960 减 1959。
years = data[1:, 0].astype(int)
changes = np.diff(data[:, 1:], axis=0)
X = StandardScaler().fit_transform(changes)
pca = PCA(n_components=2)
scores = pca.fit_transform(X)
variance = 100 * pca.explained_variance_ratio_
labels = ["Fossil emissions", "Land-use emissions",
          "Atmospheric growth", "Ocean sink", "Land sink"]
corr = np.corrcoef(X.T, scores.T)[:5, 5:]
print(f"PC1 {variance[0]:.2f}%  PC2 {variance[1]:.2f}%  合计 {variance.sum():.2f}%")
for label, (x, y) in zip(labels, corr):
    print(f"{label:20s} {x:6.3f} {y:6.3f}")
print(f"陆地与海洋碳汇年际变化的相关系数 {np.corrcoef(changes.T)[3, 4]:.3f}")

# 左图按年份着色，右图单独展示变量与主成分的相关系数。
fig, (ax, arrows) = plt.subplots(1, 2, figsize=(12, 5.8), layout="constrained")
fig.suptitle("Global carbon budget   /   Year-to-year changes",
             fontsize=17, weight="bold", color="#183f3d")
for panel, title in [(ax, "Annual scores"), (arrows, "Variable correlations")]:
    panel.set_title(title, color="#346965", fontsize=13)
    panel.axhline(0, color="#c5d4d4", lw=1)
    panel.axvline(0, color="#c5d4d4", lw=1)
    panel.set(xlabel=f"PC1  ({variance[0]:.2f}%)", ylabel=f"PC2  ({variance[1]:.2f}%)")
    panel.spines[["top", "right"]].set_visible(False)
    panel.set_aspect("equal")
points = ax.scatter(*scores.T, c=years, cmap="viridis", s=62,
                    edgecolors="white", linewidth=0.8)
fig.colorbar(points, ax=ax, shrink=0.8, ticks=[1960, 1980, 2000, 2024])
for year, offset in [(1998, (6, 4)), (2020, (6, 4)), (2024, (-27, 19))]:
    ax.annotate(str(year), scores[years == year][0], xytext=offset,
                textcoords="offset points", fontsize=10, arrowprops=dict(arrowstyle="-", color="#344"))
arrows.add_patch(plt.Circle((0, 0), 1, fill=False, color="#a3babb"))
arrows.set(xlim=(-1.15, 1.15), ylim=(-1.15, 1.15))
for label, end in zip(labels, corr):
    color = "#126954" if label == "Land sink" else (
        "#1966a0" if label == "Ocean sink" else "#9c4824")
    arrows.annotate("", xy=end, xytext=(0, 0),
                    arrowprops=dict(arrowstyle="-|>", lw=2, color=color))
    offset = -17 if label == "Atmospheric growth" else 6
    arrows.annotate(label, end, xytext=(0, offset), textcoords="offset points",
                    ha=("left" if label in ("Fossil emissions", "Ocean sink", "Atmospheric growth") else "right"), color=color, weight="bold")
plt.show()
