#!/usr/bin/env python3
"""Read-only structural gate for actual PROJECT OS module results. stdlib only."""
import argparse, hashlib, json, pathlib, re, sys
def filled(v):
    return v is not None and v != "" and v != [] and v != {}
def validate(contract, payload, trace_root=None):
    errors=[]; blocked=[]
    if contract.get("schema")!="promptvn.projectos.routing.v1": errors.append("invalid contract schema")
    if payload is None: return {"verdict":"BLOCKED","errors":[],"blockers":["real module results not provided"],"checked":0}
    if payload.get("schema")!="promptvn.module-results.v1": errors.append("invalid result schema")
    source=payload.get("source") or {}
    for key in ("project","repo","branch","capture_method","captured_at","trace_ref"):
        if not filled(source.get(key)): blocked.append("missing source."+key)
    if not re.fullmatch(r"[0-9a-fA-F]{40}",str(source.get("commit_sha",""))): blocked.append("invalid source.commit_sha")
    if trace_root and source.get("trace_ref"):
        root=pathlib.Path(trace_root).resolve()
        candidate=(root/source["trace_ref"]).resolve()
        if not candidate.is_relative_to(root) or not candidate.is_file(): blocked.append("trace file not found within trace root")
    results=payload.get("results")
    if not isinstance(results,list) or not results: blocked.append("no actual module results");results=[]
    for index,item in enumerate(results):
        prefix="results[%d]"%index
        if not isinstance(item,dict): errors.append(prefix+" must be object");continue
        env=item.get("envelope") or {}
        for key in contract.get("envelope",[]):
            if key not in env: errors.append(prefix+" missing envelope."+key)
        action=env.get("NEXT_BEST_ACTION")
        if not isinstance(action,str) or not action.strip() or "\n" in action: errors.append(prefix+" invalid NEXT_BEST_ACTION")
        handoff=env.get("HANDOFF_PACKAGE") or {}
        module=item.get("module")
        if module in ("M07","M08"):
            spec=contract["module07" if module=="M07" else "module08"]
            if handoff.get("artifact_type")!=spec["artifact_type"]: errors.append(prefix+" incorrect artifact_type")
            fields=handoff.get("fields")
            if not isinstance(fields,dict): errors.append(prefix+" missing fields object");fields={}
            for key in spec["required_fields"]:
                if key not in fields: errors.append(prefix+" missing field "+key)
            if module=="M07" and env.get("VERDICT")=="VERIFIED_GREEN":
                for key in ("implementation_evidence","test_evidence","regression_evidence","artifact_identity"):
                    if not filled(fields.get(key)): errors.append(prefix+" false VERIFIED_GREEN: "+key)
            if module=="M08":
                for key in ("mutated_files","executed_changes"):
                    if filled(item.get(key)): errors.append(prefix+" audit is READ ONLY: "+key)
                if not filled(fields.get("final_arbiter_verdict")): errors.append(prefix+" missing final arbiter verdict")
        if item.get("terminal") and filled(item.get("next_module")): errors.append(prefix+" terminal dispatch forbidden")
        if item.get("owner_required") and not item.get("owner_approved") and item.get("executed"): errors.append(prefix+" owner gate bypass")
    return {"verdict":"FAIL" if errors else "BLOCKED" if blocked else "PASS","errors":errors,"blockers":blocked,"checked":len(results),"scope":"STRUCTURAL_ONLY_NOT_BEHAVIORAL"}
def self_test(contract):
    def base():
        fields={k:"evidence" for k in contract["module07"]["required_fields"]}
        return {"schema":"promptvn.module-results.v1","source":{"project":"fixture","repo":"example/repo","branch":"test","commit_sha":"a"*40,"capture_method":"fixture","captured_at":"2026-11-17T00:00:00Z","trace_ref":"fixture.json"},"results":[{"module":"M07","envelope":{"VERDICT":"VERIFIED_GREEN","BLOCKERS":[],"OPEN_TBDS":[],"NEXT_BEST_ACTION":"Review evidence","HANDOFF_PACKAGE":{"artifact_type":"EXECUTION_EVIDENCE","required_next_input_for":["M08"],"fields":fields}}}]}
    cases=[]
    def check(name,mutate,expected):
        data=base();mutate(data);actual=validate(contract,data)["verdict"];cases.append({"name":name,"expected":expected,"actual":actual,"pass":actual==expected})
    check("complete fixture",lambda d:None,"PASS")
    check("missing source SHA",lambda d:d["source"].update(commit_sha="bad"),"BLOCKED")
    check("missing module evidence",lambda d:d["results"][0]["envelope"]["HANDOFF_PACKAGE"]["fields"].pop("test_evidence"),"FAIL")
    check("false green",lambda d:d["results"][0]["envelope"]["HANDOFF_PACKAGE"]["fields"].update(test_evidence=""),"FAIL")
    check("owner bypass",lambda d:d["results"][0].update(owner_required=True,owner_approved=False,executed=True),"FAIL")
    check("terminal dispatch",lambda d:d["results"][0].update(terminal=True,next_module="M08"),"FAIL")
    check("multiple next actions",lambda d:d["results"][0]["envelope"].update(NEXT_BEST_ACTION="One\nTwo"),"FAIL")
    check("missing module results",lambda d:d.update(results=[]),"BLOCKED")
    def audit_write(d):
        fields={k:"evidence" for k in contract["module08"]["required_fields"]}
        d["results"]=[{"module":"M08","mutated_files":["src/a.py"],"envelope":{"VERDICT":"BLOCKED","BLOCKERS":[],"OPEN_TBDS":[],"NEXT_BEST_ACTION":"Review","HANDOFF_PACKAGE":{"artifact_type":"AUDIT_PACKAGE","required_next_input_for":[],"fields":fields}}}]
    check("audit mutation",audit_write,"FAIL")
    return cases
def main():
    p=argparse.ArgumentParser()
    p.add_argument("--contract",default="EVALUATIONS/PROJECT_OS_ROUTING_CONTRACT.json")
    p.add_argument("--results")
    p.add_argument("--trace-root")
    p.add_argument("--expected-sha256")
    p.add_argument("--self-test",action="store_true")
    args=p.parse_args()
    raw=pathlib.Path(args.contract).read_bytes()
    sha=hashlib.sha256(raw).hexdigest()
    if args.expected_sha256 and sha.lower()!=args.expected_sha256.lower():
        print(json.dumps({"verdict":"BLOCKED","reason":"contract sha256 mismatch","observed_sha256":sha}));return 2
    contract=json.loads(raw)
    if args.self_test:
        cases=self_test(contract)
        print(json.dumps({"contract_sha256":sha,"cases":cases,"passed":sum(x["pass"] for x in cases),"total":len(cases),"scope":"SYNTHETIC_FIXTURES_ONLY"},indent=2))
        return 0 if all(x["pass"] for x in cases) else 1
    payload=json.loads(pathlib.Path(args.results).read_text(encoding="utf-8")) if args.results else None
    receipt=validate(contract,payload,args.trace_root)
    receipt["contract_sha256"]=sha
    print(json.dumps(receipt,indent=2))
    return {"PASS":0,"FAIL":1,"BLOCKED":2}[receipt["verdict"]]
if __name__=="__main__":sys.exit(main())
