import pandas as pd
import joblib
from sklearn.model_selection import train_test_split
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.pipeline import Pipeline
from sklearn.naive_bayes import MultinomialNB

df = pd.read_excel("veterinary_dataset_clean.xlsx")

df["text"] = (
    df["core_symptom"].astype(str) + " " +
    df["symptom_1"].astype(str) + " " +
    df["symptom_2"].astype(str) + " " +
    df["symptom_3"].astype(str)
)

X = df["text"]
y = df["disease"]

X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.2, random_state=42
)

model = Pipeline([
    ("tfidf", TfidfVectorizer(ngram_range=(1,2))),
    ("clf", MultinomialNB())
])

model.fit(X_train, y_train)

print("Accuracy:", model.score(X_test, y_test))

joblib.dump(model, "disease_model.pkl")