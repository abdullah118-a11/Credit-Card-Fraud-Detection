"""Test setup: in-memory SQLite DB (nothing written to data/), real saved model + scaler."""

import os

# Must be set before the app is imported
os.environ["ENVIRONMENT"] = "test"
os.environ["DATABASE_URL"] = "sqlite://"
os.environ["API_KEYS"] = "test-key"

import pytest  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402
from sqlalchemy import create_engine  # noqa: E402
from sqlalchemy.orm import sessionmaker  # noqa: E402
from sqlalchemy.pool import StaticPool  # noqa: E402

from app.db.session import Base, get_db  # noqa: E402
from app.main import app  # noqa: E402
from app.schemas.prediction import FEATURE_NAMES  # noqa: E402

API_KEY = {"X-API-Key": "test-key"}

engine = create_engine("sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool)
TestingSession = sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)


def override_get_db():
    db = TestingSession()
    try:
        yield db
    finally:
        db.close()


@pytest.fixture(scope="session")
def client():
    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as c:  # runs lifespan -> loads the real model
        yield c
    app.dependency_overrides.clear()


@pytest.fixture(autouse=True)
def clean_db():
    Base.metadata.drop_all(engine)
    Base.metadata.create_all(engine)
    yield


# A genuine-looking and a fraud-looking row from the public creditcard.csv dataset
GENUINE = dict(zip(FEATURE_NAMES, [
    0.0, -1.3598071336738, -0.0727811733098497, 2.53634673796914, 1.37815522427443, -0.338320769942518,
    0.462387777762292, 0.239598554061257, 0.0986979012610507, 0.363786969611213, 0.0907941719789316,
    -0.551599533260813, -0.617800855762348, -0.991389847235408, -0.311169353699879, 1.46817697209427,
    -0.470400525259478, 0.207971241929242, 0.0257905801985591, 0.403992960255733, 0.251412098239705,
    -0.018306777944153, 0.277837575558899, -0.110473910188767, 0.0669280749146731, 0.128539358273528,
    -0.189114843888824, 0.133558376740387, -0.0210530534538215, 149.62,
]))
FRAUD = dict(zip(FEATURE_NAMES, [
    406.0, -2.3122265423263, 1.95199201064158, -1.60985073229769, 3.9979055875468, -0.522187864667764,
    -1.42654531920595, -2.53738730624579, 1.39165724829804, -2.77008927719433, -2.77227214465915,
    3.20203320709635, -2.89990738849473, -0.595221881324605, -4.28925378244217, 0.389724120274487,
    -1.14074717980657, -2.83005567450437, -0.0168224681808257, 0.416955705037907, 0.126910559061474,
    0.517232370861764, -0.0350493686052974, -0.465211076182388, 0.320198198514526, 0.0445191674731724,
    0.177839798284401, 0.261145002567677, -0.143275874698919, 0.0,
]))
