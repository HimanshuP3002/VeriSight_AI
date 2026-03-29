import pickle

import pandas as pd
from sklearn.linear_model import LogisticRegression
from sklearn.preprocessing import StandardScaler


data = {
    "age": [25, 30, 45, 35, 22, 40, 28, 50],
    "income": [30000, 50000, 80000, 60000, 20000, 90000, 40000, 100000],
    "loan_approved": [0, 1, 1, 1, 0, 1, 0, 1],
}

df = pd.DataFrame(data)
X = df[["age", "income"]]
y = df["loan_approved"]

scaler = StandardScaler()
X_scaled = scaler.fit_transform(X)

model = LogisticRegression()
model.fit(X_scaled, y)

with open("app/models/model.pkl", "wb") as model_file:
    pickle.dump((model, scaler), model_file)

print("Model trained with scaling")
