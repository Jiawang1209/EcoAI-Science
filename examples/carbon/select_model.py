# 全球陆地碳汇：比较 15 个回归模型，逐年回测下一年的吸收量
import matplotlib.pyplot as plt
import numpy as np
from sklearn.dummy import DummyRegressor
from sklearn.ensemble import (AdaBoostRegressor, ExtraTreesRegressor,
                              GradientBoostingRegressor, RandomForestRegressor)
from sklearn.kernel_ridge import KernelRidge
from sklearn.linear_model import (BayesianRidge, ElasticNet, HuberRegressor,
                                  Lasso, LinearRegression, Ridge)
from sklearn.metrics import mean_absolute_error
from sklearn.model_selection import TimeSeriesSplit, cross_val_score
from sklearn.neighbors import KNeighborsRegressor
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.svm import SVR
from sklearn.tree import DecisionTreeRegressor

data = np.loadtxt("carbon-budget.csv", delimiter=",", skiprows=1)
if (data.shape != (66, 6) or not np.isfinite(data).all()
        or not np.array_equal(data[:, 0], np.arange(1959, 2025))):
    raise ValueError("请核对 1959–2024 年各列是否连续、完整")

# 预测年份 t 的陆地碳汇。输入仅含上一年各项通量和前五年陆地碳汇均值。
years = data[5:, 0].astype(int)
y = data[5:, -1]
past_mean = np.array([data[i-5:i, -1].mean() for i in range(5, len(data))])
X = np.column_stack([data[4:-1, 1:], past_mean])
train = years < 2015
X_train, X_test = X[train], X[~train]
y_train, y_test = y[train], y[~train]

models = {
    "Training mean": DummyRegressor(),
    "Linear": LinearRegression(),
    "Ridge": Ridge(),
    "Lasso": Lasso(alpha=0.05),
    "Elastic net": ElasticNet(alpha=0.1),
    "Bayesian ridge": BayesianRidge(),
    "Huber": HuberRegressor(),
    "Kernel ridge": KernelRidge(kernel="rbf"),
    "SVR": SVR(),
    "K-neighbors": KNeighborsRegressor(),
    "Decision tree": DecisionTreeRegressor(max_depth=3, random_state=42),
    "Random forest": RandomForestRegressor(random_state=42),
    "Extra trees": ExtraTreesRegressor(random_state=42),
    "AdaBoost": AdaBoostRegressor(random_state=42),
    "Gradient boost": GradientBoostingRegressor(random_state=42),
}

# 扩展训练窗口。每折独立拟合标准化参数，再验证随后的六年。
folds = list(TimeSeriesSplit(n_splits=5, test_size=6).split(X_train))
scores = {}
for name, model in models.items():
    pipeline = make_pipeline(StandardScaler(), model)
    scores[name] = -cross_val_score(pipeline, X_train, y_train, cv=folds,
                                    scoring="neg_mean_absolute_error", error_score="raise")


def selection_key(name):
    return scores[name].mean(), scores[name].std(), name


ranking = sorted(scores, key=selection_key)
best = ranking[0]
# 冻结模型参数。每年可使用上一年的历史值，不做十步外推。
selected = make_pipeline(StandardScaler(), models[best]).fit(X_train, y_train)
predicted = selected.predict(X_test)
mae = mean_absolute_error(y_test, predicted)
baseline = mean_absolute_error(y_test, past_mean[~train])
print(f"{best}  验证 MAE {scores[best].mean():.3f} GtC/yr")
print(f"2015–2024  回测 MAE {mae:.3f}  前五年均值 MAE {baseline:.3f} GtC/yr")

fig, (ax, curve) = plt.subplots(1, 2, figsize=(12, 6), layout="constrained")
fig.suptitle("Global land sink   /   One-year-ahead estimates",
             fontsize=17, weight="bold", color="#183f3d")
ax.set_title("Five temporal folds   /   1964–2014")
for i, name in enumerate(ranking):
    values = scores[name]
    ax.hlines(i, values.min(), values.max(), lw=2, color="#afccce")
    ax.scatter(values.mean(), i, s=65, color="#b04c1d" if i == 0 else "#16796a")
ax.set_yticks(range(len(ranking)), ranking)
ax.invert_yaxis()
ax.set_xlabel("Mean absolute error (GtC/yr)")
curve.set_title("Holdout   /   2015–2024")
curve.plot(years[~train], y_test, "o-", color="#16796a", label="Budget estimate")
curve.plot(years[~train], predicted, "o-", color="#b04c1d", label=best)
curve.plot(years[~train], past_mean[~train], "--", color="#627686", label="Prior 5-year mean")
curve.set(xlabel="Target year", ylabel="Land sink (GtC/yr)")
curve.legend(frameon=False)
for panel in (ax, curve):
    panel.spines[["right", "top"]].set_visible(False)
    panel.grid(axis="x", alpha=0.2)
plt.show()
