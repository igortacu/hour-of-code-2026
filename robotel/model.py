"""
Modelul roboțelului: regresie logistică binară, în forma cea mai simplă.

Algoritmul este cel din Sigmoid Machine Learning Handbook (cap. 6),
scris fără numpy, ca să se poată citi rând cu rând.

    1. Calculăm un scor:      z = w1*x1 + w2*x2 + ... + b
    2. Îl transformăm în probabilitate cu sigmoid:  p = 1 / (1 + e^(-z))
    3. Dacă p > 0.5, spunem „metal”. Altfel, „plastic”.
    4. La antrenare, mutăm puțin greutățile w în direcția care
       micșorează greșeala (gradient descent), de multe ori la rând.
"""

import math


def sigmoid(z):
    """Transformă orice număr într-o probabilitate între 0 și 1."""
    return 1 / (1 + math.exp(-z))


class LogisticRegression:
    def __init__(self, learning_rate=0.5, max_iter=500):
        self.learning_rate = learning_rate  # cât de mari sunt pașii
        self.max_iter = max_iter            # de câte ori repetăm pasul
        self.coef_ = []                     # greutățile + biasul (ultimul)

    def scor(self, x):
        """z = w1*x1 + w2*x2 + ... + b  (b este ultima greutate)."""
        z = self.coef_[-1]
        for w, valoare in zip(self.coef_, x):
            z += w * valoare
        return z

    def fit(self, X, y):
        """X: lista de obiecte (fiecare o listă de 0/1), y: 1=metal, 0=plastic."""
        n = len(X)
        self.coef_ = [0.0] * (len(X[0]) + 1)  # pornim de la zero

        for _ in range(self.max_iter):
            gradient = [0.0] * len(self.coef_)
            for x, eticheta in zip(X, y):
                greseala = sigmoid(self.scor(x)) - eticheta   # p - y
                for j, valoare in enumerate(x + [1]):          # 1 = pentru bias
                    gradient[j] += greseala * valoare / n
            for j in range(len(self.coef_)):
                self.coef_[j] -= self.learning_rate * gradient[j]
        return self

    def predict_proba(self, x):
        """Probabilitatea ca obiectul să fie din metal."""
        return sigmoid(self.scor(x))

    def predict(self, x):
        return 1 if self.predict_proba(x) > 0.5 else 0
