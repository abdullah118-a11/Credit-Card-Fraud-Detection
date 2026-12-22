"""
Fraud Detection Pipeline with SMOTE and Keras Artificial Neural Network.

Offline training script. The API does NOT run this: it serves the saved artifacts in
`artifacts/`. Run from the project root:

    python training/train.py --data data/creditcard_short.csv
"""

import argparse
import os
from pathlib import Path
import joblib
import numpy as np
import pandas as pd
import tensorflow as tf
from typing import Tuple
from tensorflow.keras import layers, models, callbacks
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler
from sklearn.metrics import classification_report, confusion_matrix
from imblearn.over_sampling import SMOTE

ROOT = Path(__file__).resolve().parents[1]
ARTIFACTS = ROOT / "artifacts"
SEED = 42


def load_and_preprocess_data(
    file_path: str
) -> Tuple[np.ndarray, np.ndarray, np.ndarray, np.ndarray, np.ndarray, np.ndarray, StandardScaler]:
    """Loads dataset, performs stratified train/validation/test split, scales features strictly
    on train, and applies SMOTE dynamically to the training set only.

    The validation set is split off BEFORE SMOTE so early stopping is measured on real
    (not synthetic) transactions."""
    df = pd.read_csv(file_path)

    if df.isnull().values.any():
        df = df.dropna()

    X = df.drop(columns=["Class"]).values
    y = df["Class"].values

    # Stratified Train / Validation / Test split
    X_train_raw, X_test_raw, y_train, y_test = train_test_split(
        X, y, test_size=0.2, stratify=y, random_state=SEED
    )
    X_train_raw, X_val_raw, y_train, y_val = train_test_split(
        X_train_raw, y_train, test_size=0.15, stratify=y_train, random_state=SEED
    )

    # Scale Features (fit on train only)
    scaler = StandardScaler()
    X_train_scaled = scaler.fit_transform(X_train_raw)
    X_val_scaled = scaler.transform(X_val_raw)
    X_test_scaled = scaler.transform(X_test_raw)

    # Calculate current ratio of minority class
    n_minority = sum(y_train == 1)
    n_majority = sum(y_train == 0)
    current_ratio = n_minority / n_majority
    print(f"Initial train distribution: {n_majority} genuine, {n_minority} fraud (ratio: {current_ratio:.4f})")

    # Handle Imbalance dynamically
    if current_ratio < 0.1:
        smote = SMOTE(sampling_strategy=0.1, random_state=SEED)
        X_train_res, y_train_res = smote.fit_resample(X_train_scaled, y_train)
        print("SMOTE applied with sampling_strategy=0.1")
    elif current_ratio < 0.5:
        smote = SMOTE(sampling_strategy=0.5, random_state=SEED)
        X_train_res, y_train_res = smote.fit_resample(X_train_scaled, y_train)
        print("SMOTE applied with sampling_strategy=0.5")
    else:
        X_train_res, y_train_res = X_train_scaled, y_train
        print("No SMOTE needed; dataset is already balanced.")

    return X_train_res, y_train_res, X_val_scaled, y_val, X_test_scaled, y_test, scaler

def build_ann_model(input_dim: int) -> models.Sequential:
    """Builds a regularized, lightweight ANN for fast inference."""
    model = models.Sequential([
        layers.Input(shape=(input_dim,)),
        layers.Dense(64, kernel_initializer="he_normal"),
        layers.BatchNormalization(),
        layers.Activation("relu"),
        layers.Dropout(0.3),
        layers.Dense(32, kernel_initializer="he_normal"),
        layers.BatchNormalization(),
        layers.Activation("relu"),
        layers.Dropout(0.2),
        layers.Dense(1, activation="sigmoid")
    ])

    metrics = [
        tf.keras.metrics.BinaryAccuracy(name="accuracy"),
        tf.keras.metrics.Precision(name="precision"),
        tf.keras.metrics.Recall(name="recall"),
        tf.keras.metrics.AUC(name="pr_auc", curve="PR")
    ]

    model.compile(
        optimizer=tf.keras.optimizers.Adam(learning_rate=1e-3),
        loss="binary_crossentropy",
        metrics=metrics
    )
    return model

def evaluate_thresholds(y_true: np.ndarray, y_prob: np.ndarray, thresholds=(0.3, 0.5, 0.7)):
    """Prints classification report metrics for multiple prediction thresholds."""
    for th in thresholds:
        y_pred = (y_prob >= th).astype(int)
        print(f"\n{'='*20} Threshold: {th} {'='*20}")
        print(classification_report(y_true, y_pred, target_names=["Genuine", "Fraud"], zero_division=0))
        print("Confusion Matrix:")
        print(confusion_matrix(y_true, y_pred))

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Train the fraud detection ANN")
    parser.add_argument("--data", default=str(ROOT / "data" / "creditcard_short.csv"))
    parser.add_argument("--out", default=str(ARTIFACTS), help="Directory for model + scaler")
    parser.add_argument("--epochs", type=int, default=30)
    args = parser.parse_args()

    if not os.path.exists(args.data):
        raise FileNotFoundError(f"{args.data} not found. Download the dataset into data/ first.")

    tf.keras.utils.set_random_seed(SEED)
    out_dir = Path(args.out)
    out_dir.mkdir(parents=True, exist_ok=True)

    # Preprocess
    X_train, y_train, X_val, y_val, X_test, y_test, scaler = load_and_preprocess_data(args.data)
    joblib.dump(scaler, out_dir / "scaler.joblib")
    print(f"StandardScaler saved to {out_dir / 'scaler.joblib'}")

    # Build and Train
    model = build_ann_model(X_train.shape[1])
    model.summary()

    early_stopping = callbacks.EarlyStopping(
        monitor="val_pr_auc",
        patience=5,
        mode="max",
        restore_best_weights=True
    )

    model.fit(
        X_train, y_train,
        validation_data=(X_val, y_val),
        epochs=args.epochs,
        batch_size=256,
        shuffle=True,
        callbacks=[early_stopping],
        verbose=1
    )

    # Save the trained model
    model.save(out_dir / "fraud_detection_model.keras")
    print(f"Model saved to {out_dir / 'fraud_detection_model.keras'}")

    # Evaluate
    y_pred_prob = model.predict(X_test).flatten()
    evaluate_thresholds(y_test, y_pred_prob)
