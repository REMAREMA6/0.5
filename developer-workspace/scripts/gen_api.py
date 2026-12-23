# Turns both API descriptions into app/src/api.json, so the screens are built from the real lists.
# Usage: python3 gen_api.py <opencode-openapi.json> <instabox-openapi.json>
import json, pathlib, sys
VERBS = ("get", "post", "put", "patch", "delete")
def slim(s, doc, depth=0):
    if not isinstance(s, dict): return {}
    if "$ref" in s:
        if depth > 6: return {}
        return slim(doc["components"]["schemas"][s["$ref"].split("/")[-1]], doc, depth + 1)
    out = {k: s[k] for k in ("type", "enum", "required") if k in s}
    if "const" in s: out["enum"] = [s["const"]]
    if depth > 6: return out
    if "properties" in s: out["properties"] = {k: slim(v, doc, depth + 1) for k, v in s["properties"].items()}
    if isinstance(s.get("additionalProperties"), dict): out["additionalProperties"] = slim(s["additionalProperties"], doc, depth + 1)
    if "items" in s: out["items"] = slim(s["items"], doc, depth + 1)
    for k in ("anyOf", "oneOf"):
        if k in s: out["anyOf"] = [slim(v, doc, depth + 1) for v in s[k]]
    return out
def operations(doc):
    rows = []
    for path, item in doc["paths"].items():
        for verb, op in item.items():
            if verb not in VERBS: continue
            params = item.get("parameters", []) + op.get("parameters", [])
            body = op.get("requestBody", {}).get("content", {}).get("application/json", {}).get("schema")
            rows.append({"m": verb.upper(), "p": path, "s": op.get("summary", ""),
                "q": [p["name"] for p in params if isinstance(p, dict) and p.get("in") in ("path", "query")],
                "b": slim(body, doc, 3) if body else None})
    return rows
oc, ib = (json.load(open(f)) for f in sys.argv[1:3])
out = {"oc": operations(oc), "ib": operations(ib), "config": slim(oc["components"]["schemas"]["Config"], oc)}
target = pathlib.Path(__file__).resolve().parents[2] / "app/src/api.json"
target.write_text(json.dumps(out, separators=(",", ":")))
print(len(out["oc"]), "OpenCode,", len(out["ib"]), "InstaBox,", len(out["config"]["properties"]), "settings,", target.stat().st_size, "bytes")
