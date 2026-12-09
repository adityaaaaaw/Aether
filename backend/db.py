import json
import os
from pathlib import Path
from typing import Any, Dict, List, Literal, Protocol

import httpx

DEFAULT_LOCAL_DB_PATH = Path(__file__).resolve().parent / "data" / "local_state.json"

EMPTY_STATE: Dict[str, Any] = {
    "incidents": [],
    "warehouses": [],
    "vehicles": [],
    "decisions": [],
    "deliveries": [],
}


class DatabaseAdapter(Protocol):
    backend_name: Literal["firestore", "local-json"]

    async def save_incident(self, incident: Dict[str, Any]) -> None: ...
    async def save_warehouses(self, warehouses: List[Dict[str, Any]]) -> None: ...
    async def save_vehicles(self, vehicles: List[Dict[str, Any]]) -> None: ...
    async def save_decision_logs(self, logs: List[Dict[str, Any]]) -> None: ...
    async def save_deliveries(self, deliveries: List[Dict[str, Any]]) -> None: ...
    async def get_state(self) -> Dict[str, Any]: ...
    async def reset_state(self) -> None: ...


class LocalJsonDatabaseAdapter:
    """Zero-cost local persistence adapter compatible with existing local_state.json."""

    backend_name: Literal["firestore", "local-json"] = "local-json"

    def __init__(self, file_path: Path = DEFAULT_LOCAL_DB_PATH) -> None:
        self.file_path = file_path
        self.file_path.parent.mkdir(parents=True, exist_ok=True)
        if not self.file_path.exists():
            self._write(dict(EMPTY_STATE))

    def _read(self) -> Dict[str, Any]:
        try:
            raw = json.loads(self.file_path.read_text(encoding="utf-8"))
            return {
                "incidents": raw.get("incidents", []),
                "warehouses": raw.get("warehouses", []),
                "vehicles": raw.get("vehicles", []),
                "decisions": raw.get("decisions", []),
                "deliveries": raw.get("deliveries", []),
            }
        except Exception:
            return dict(EMPTY_STATE)

    def _write(self, data: Dict[str, Any]) -> None:
        self.file_path.write_text(json.dumps(data, indent=2), encoding="utf-8")

    async def save_incident(self, incident: Dict[str, Any]) -> None:
        state = self._read()
        incidents = [i for i in state["incidents"] if i.get("id") != incident.get("id")]
        incidents.insert(0, incident)
        state["incidents"] = incidents[:50]
        self._write(state)

    async def save_warehouses(self, warehouses: List[Dict[str, Any]]) -> None:
        if not warehouses:
            return
        state = self._read()
        state["warehouses"] = warehouses
        self._write(state)

    async def save_vehicles(self, vehicles: List[Dict[str, Any]]) -> None:
        if not vehicles:
            return
        state = self._read()
        state["vehicles"] = vehicles
        self._write(state)

    async def save_decision_logs(self, logs: List[Dict[str, Any]]) -> None:
        state = self._read()
        state["decisions"] = (logs + state["decisions"])[:100]
        self._write(state)

    async def save_deliveries(self, deliveries: List[Dict[str, Any]]) -> None:
        state = self._read()
        state["deliveries"] = (deliveries + state["deliveries"])[:100]
        self._write(state)

    async def get_state(self) -> Dict[str, Any]:
        return self._read()

    async def reset_state(self) -> None:
        self._write(dict(EMPTY_STATE))


class FirestoreRestAdapter:
    """
    Spark-plan Cloud Firestore adapter via REST API.
    Falls back cleanly to LocalJsonDatabaseAdapter on network or quota errors.
    """

    backend_name: Literal["firestore", "local-json"] = "firestore"

    def __init__(
        self,
        project_id: str,
        api_key: str,
        fallback: LocalJsonDatabaseAdapter,
        id_token: str = "",
    ) -> None:
        self.project_id = project_id
        self.api_key = api_key
        self.id_token = id_token
        self.fallback = fallback
        self.base_url = (
            f"https://firestore.googleapis.com/v1/projects/{project_id}"
            f"/databases/(default)/documents"
        )

    async def _patch_doc(self, collection: str, doc_id: str, payload: Any) -> None:
        try:
            headers: Dict[str, str] = {}
            if self.id_token:
                headers["Authorization"] = f"Bearer {self.id_token}"
            async with httpx.AsyncClient(timeout=3.5) as client:
                await client.patch(
                    f"{self.base_url}/{collection}/{doc_id}?key={self.api_key}",
                    headers=headers,
                    json={"fields": {"payload": {"stringValue": json.dumps(payload)}}},
                )
        except Exception:
            pass

    async def save_incident(self, incident: Dict[str, Any]) -> None:
        await self.fallback.save_incident(incident)
        await self._patch_doc("incidents", str(incident.get("id") or "latest"), incident)

    async def save_warehouses(self, warehouses: List[Dict[str, Any]]) -> None:
        await self.fallback.save_warehouses(warehouses)
        for wh in warehouses:
            await self._patch_doc("warehouses", str(wh.get("id") or "wh"), wh)

    async def save_vehicles(self, vehicles: List[Dict[str, Any]]) -> None:
        await self.fallback.save_vehicles(vehicles)
        for veh in vehicles:
            await self._patch_doc("vehicles", str(veh.get("id") or "veh"), veh)

    async def save_decision_logs(self, logs: List[Dict[str, Any]]) -> None:
        await self.fallback.save_decision_logs(logs)
        for log in logs:
            await self._patch_doc("decisions", str(log.get("id") or "dec"), log)

    async def save_deliveries(self, deliveries: List[Dict[str, Any]]) -> None:
        await self.fallback.save_deliveries(deliveries)
        for d in deliveries:
            await self._patch_doc("deliveries", str(d.get("vehicleId") or "del"), d)

    async def get_state(self) -> Dict[str, Any]:
        return await self.fallback.get_state()

    async def reset_state(self) -> None:
        await self.fallback.reset_state()


def get_database_adapter() -> DatabaseAdapter:
    local = LocalJsonDatabaseAdapter()
    project_id = os.getenv("FIREBASE_PROJECT_ID", "").strip()
    api_key = os.getenv("FIREBASE_API_KEY", "").strip()
    id_token = os.getenv("FIREBASE_ID_TOKEN", "").strip()
    if project_id and api_key:
        return FirestoreRestAdapter(project_id, api_key, local, id_token=id_token)
    return local
