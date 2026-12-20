"""
Fraud Detection Pipeline with SMOTE and Keras Artificial Neural Network.
"""

import os
import time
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

def load_and_preprocess_data(
    file_path: str
) -> Tuple[np.ndarray, np.ndarray, np.ndarray, np.ndarray, StandardScaler]:
    """Loads dataset, performs stratified split, scales features strictly on train,
    and applies SMOTE dynamically to the training set only."""
    df = pd.read_csv(file_path)

    if df.isnull().values.any():
        df = df.dropna()

    X = df.drop(columns=["Class"]).values
    y = df["Class"].values

    # Stratified Train-Test Split
    X_train_raw, X_test_raw, y_train, y_test = train_test_split(
        X, y, test_size=0.2, stratify=y, random_state=42
    )

    # Scale Features
    scaler = StandardScaler()
    X_train_scaled = scaler.fit_transform(X_train_raw)
    X_test_scaled = scaler.transform(X_test_raw)

    # Save scaler
    joblib.dump(scaler, "scaler.joblib")
    print("StandardScaler saved as 'scaler.joblib'")

    # Calculate current ratio of minority class
    n_minority = sum(y_train == 1)
    n_majority = sum(y_train == 0)
    current_ratio = n_minority / n_majority
    print(f"Initial train distribution: {n_majority} genuine, {n_minority} fraud (ratio: {current_ratio:.4f})")

    # Handle Imbalance dynamically
    if current_ratio < 0.1:
        smote = SMOTE(sampling_strategy=0.1, random_state=42)
        X_train_res, y_train_res = smote.fit_resample(X_train_scaled, y_train)
        print("SMOTE applied with sampling_strategy=0.1")
    elif current_ratio < 0.5:
        smote = SMOTE(sampling_strategy=0.5, random_state=42)
        X_train_res, y_train_res = smote.fit_resample(X_train_scaled, y_train)
        print("SMOTE applied with sampling_strategy=0.5")
    else:
        X_train_res, y_train_res = X_train_scaled, y_train
        print("No SMOTE needed; dataset is already balanced.")

    return X_train_res, y_train_res, X_test_scaled, y_test, scaler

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

def evaluate_thresholds(y_true: np.ndarray, y_prob: np.ndarray, thresholds=[0.3, 0.5, 0.7]):
    """Prints classification report metrics for multiple prediction thresholds."""
    for th in thresholds:
        y_pred = (y_prob >= th).astype(int)
        print(f"\n{'='*20} Threshold: {th} {'='*20}")
        print(classification_report(y_true, y_pred, target_names=["Genuine", "Fraud"], zero_division=0))
        print("Confusion Matrix:")
        print(confusion_matrix(y_true, y_pred))

if __name__ == "__main__":
    # Filepath configuration
    dataset_path = "creditcard_short.csv"
    
    if not os.path.exists(dataset_path):
        raise FileNotFoundError(f"{dataset_path} not found. Please place it in this directory before running.")

    # Preprocess
    X_train, y_train, X_test, y_test, scaler = load_and_preprocess_data(dataset_path)

    # Build and Train
    model = build_ann_model(X_train.shape[1])
    model.summary()

    early_stopping = callbacks.EarlyStopping(
        monitor="val_pr_auc",
        patience=5,
        mode="max",
        restore_best_weights=True
    )

    history = model.fit(
        X_train, y_train,
        validation_split=0.15,
        epochs=30,
        batch_size=256,
        callbacks=[early_stopping],
        verbose=1
    )

    # Save the trained model
    model.save("fraud_detection_model.keras")
    print("Model saved as 'fraud_detection_model.keras'")

    # Evaluate
    y_pred_prob = model.predict(X_test).flatten()
    evaluate_thresholds(y_test, y_pred_prob)
