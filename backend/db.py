import json
import os
from pathlib import Path
from typing import Any, Dict, List, Literal, Optional, Protocol

import httpx


def _default_local_db_path() -> Path:
    # Vercel serverless /var/task is read-only; /tmp is used only as ephemeral fallback.
    if os.getenv("VERCEL", "").strip() == "1":
        return Path("/tmp/aether_local_state.json")
    return Path(__file__).resolve().parent / "data" / "local_state.json"


EMPTY_STATE: Dict[str, Any] = {
    "incidents": [],
    "warehouses": [],
    "vehicles": [],
    "decisions": [],
    "deliveries": [],
}


class DatabaseAdapter(Protocol):
    backend_name: Literal["firestore", "local-json"]

    async def save_incident(
        self, incident: Dict[str, Any], id_token: Optional[str] = None
    ) -> None: ...
    async def save_warehouses(
        self, warehouses: List[Dict[str, Any]], id_token: Optional[str] = None
    ) -> None: ...
    async def save_vehicles(
        self, vehicles: List[Dict[str, Any]], id_token: Optional[str] = None
    ) -> None: ...
    async def save_decision_logs(
        self, logs: List[Dict[str, Any]], id_token: Optional[str] = None
    ) -> None: ...
    async def save_deliveries(
        self, deliveries: List[Dict[str, Any]], id_token: Optional[str] = None
    ) -> None: ...
    async def get_state(self, id_token: Optional[str] = None) -> Dict[str, Any]: ...
    async def reset_state(self, id_token: Optional[str] = None) -> None: ...


class LocalJsonDatabaseAdapter:
    """Zero-cost local persistence adapter for local development."""

    backend_name: Literal["firestore", "local-json"] = "local-json"

    def __init__(self, file_path: Optional[Path] = None) -> None:
        self.file_path = file_path or _default_local_db_path()
        try:
            self.file_path.parent.mkdir(parents=True, exist_ok=True)
            if not self.file_path.exists():
                self._write(dict(EMPTY_STATE))
        except OSError:
            pass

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
        try:
            self.file_path.write_text(json.dumps(data, indent=2), encoding="utf-8")
        except OSError:
            pass

    async def save_incident(
        self, incident: Dict[str, Any], id_token: Optional[str] = None
    ) -> None:
        state = self._read()
        incidents = [i for i in state["incidents"] if i.get("id") != incident.get("id")]
        incidents.insert(0, incident)
        state["incidents"] = incidents[:50]
        self._write(state)

    async def save_warehouses(
        self, warehouses: List[Dict[str, Any]], id_token: Optional[str] = None
    ) -> None:
        if not warehouses:
            return
        state = self._read()
        state["warehouses"] = warehouses
        self._write(state)

    async def save_vehicles(
        self, vehicles: List[Dict[str, Any]], id_token: Optional[str] = None
    ) -> None:
        if not vehicles:
            return
        state = self._read()
        state["vehicles"] = vehicles
        self._write(state)

    async def save_decision_logs(
        self, logs: List[Dict[str, Any]], id_token: Optional[str] = None
    ) -> None:
        state = self._read()
        state["decisions"] = (logs + state["decisions"])[:100]
        self._write(state)

    async def save_deliveries(
        self, deliveries: List[Dict[str, Any]], id_token: Optional[str] = None
    ) -> None:
        state = self._read()
        state["deliveries"] = (deliveries + state["deliveries"])[:100]
        self._write(state)

    async def get_state(self, id_token: Optional[str] = None) -> Dict[str, Any]:
        return self._read()

    async def reset_state(self, id_token: Optional[str] = None) -> None:
        self._write(dict(EMPTY_STATE))


class FirestoreRestAdapter:
    """
    Spark-plan Cloud Firestore adapter via REST API for Vercel Serverless persistence.
    Forwards the authenticated operator's Firebase ID token so firestore.rules passes.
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

    def _headers(self, id_token: Optional[str] = None) -> Dict[str, str]:
        token = id_token or self.id_token
        return {"Authorization": f"Bearer {token}"} if token else {}

    async def _patch_doc(
        self, collection: str, doc_id: str, payload: Any, id_token: Optional[str] = None
    ) -> None:
        try:
            async with httpx.AsyncClient(timeout=3.5) as client:
                await client.patch(
                    f"{self.base_url}/{collection}/{doc_id}?key={self.api_key}",
                    headers=self._headers(id_token),
                    json={"fields": {"payload": {"stringValue": json.dumps(payload)}}},
                )
        except Exception:
            pass

    async def _list_collection(
        self, collection: str, id_token: Optional[str] = None
    ) -> Optional[List[Dict[str, Any]]]:
        try:
            async with httpx.AsyncClient(timeout=3.5) as client:
                res = await client.get(
                    f"{self.base_url}/{collection}?key={self.api_key}&pageSize=50",
                    headers=self._headers(id_token),
                )
                if res.status_code != 200:
                    return None
                docs = res.json().get("documents", [])
                items: List[Dict[str, Any]] = []
                for doc in docs:
                    raw_val = doc.get("fields", {}).get("payload", {}).get("stringValue")
                    if raw_val:
                        items.append(json.loads(raw_val))
                return items
        except Exception:
            return None

    async def save_incident(
        self, incident: Dict[str, Any], id_token: Optional[str] = None
    ) -> None:
        await self.fallback.save_incident(incident, id_token)
        await self._patch_doc("incidents", str(incident.get("id") or "latest"), incident, id_token)

    async def save_warehouses(
        self, warehouses: List[Dict[str, Any]], id_token: Optional[str] = None
    ) -> None:
        await self.fallback.save_warehouses(warehouses, id_token)
        for wh in warehouses:
            await self._patch_doc("warehouses", str(wh.get("id") or "wh"), wh, id_token)

    async def save_vehicles(
        self, vehicles: List[Dict[str, Any]], id_token: Optional[str] = None
    ) -> None:
        await self.fallback.save_vehicles(vehicles, id_token)
        for veh in vehicles:
            await self._patch_doc("vehicles", str(veh.get("id") or "veh"), veh, id_token)

    async def save_decision_logs(
        self, logs: List[Dict[str, Any]], id_token: Optional[str] = None
    ) -> None:
        await self.fallback.save_decision_logs(logs, id_token)
        for log in logs:
            await self._patch_doc("decisions", str(log.get("id") or "dec"), log, id_token)

    async def save_deliveries(
        self, deliveries: List[Dict[str, Any]], id_token: Optional[str] = None
    ) -> None:
        await self.fallback.save_deliveries(deliveries, id_token)
        for d in deliveries:
            await self._patch_doc("deliveries", str(d.get("vehicleId") or "del"), d, id_token)

    async def get_state(self, id_token: Optional[str] = None) -> Dict[str, Any]:
        # On serverless, attempt live Firestore read first so state survives cold starts
        inc = await self._list_collection("incidents", id_token)
        if inc is not None:
            wh = await self._list_collection("warehouses", id_token) or []
            veh = await self._list_collection("vehicles", id_token) or []
            dec = await self._list_collection("decisions", id_token) or []
            dels = await self._list_collection("deliveries", id_token) or []
            return {
                "incidents": inc,
                "warehouses": wh,
                "vehicles": veh,
                "decisions": dec,
                "deliveries": dels,
            }
        return await self.fallback.get_state(id_token)

    async def reset_state(self, id_token: Optional[str] = None) -> None:
        await self.fallback.reset_state(id_token)


def get_database_adapter() -> DatabaseAdapter:
    local = LocalJsonDatabaseAdapter()
    project_id = os.getenv("FIREBASE_PROJECT_ID", "").strip()
    api_key = os.getenv("FIREBASE_API_KEY", "").strip()
    id_token = os.getenv("FIREBASE_ID_TOKEN", "").strip()
    if project_id and api_key:
        return FirestoreRestAdapter(project_id, api_key, local, id_token=id_token)
    return local
