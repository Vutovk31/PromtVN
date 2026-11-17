"""PROJECT OS real result gate regression tests (stdlib only)."""
import importlib.util, json, pathlib, unittest
ROOT=pathlib.Path(__file__).resolve().parents[1]
spec=importlib.util.spec_from_file_location("gate",ROOT/"tools/projectos_contract_gate.py")
gate=importlib.util.module_from_spec(spec);spec.loader.exec_module(gate)
CONTRACT=json.loads((ROOT/"EVALUATIONS/PROJECT_OS_ROUTING_CONTRACT.json").read_text(encoding="utf-8"))
class GateTests(unittest.TestCase):
    def test_machine_contract(self):
        self.assertEqual(CONTRACT["schema"],"promptvn.projectos.routing.v1")
        self.assertEqual([x["id"] for x in CONTRACT["precedence"]],["terminal","owner","canon","drift","checkpoint","conditional","default","unknown"])
    def test_negative_mutations(self):
        cases=gate.self_test(CONTRACT)
        self.assertEqual(len(cases),9)
        self.assertTrue(all(x["pass"] for x in cases),cases)
    def test_real_input_absent_blocks(self):
        self.assertEqual(gate.validate(CONTRACT,None)["verdict"],"BLOCKED")
    def test_missing_trace_provenance_blocks(self):
        self.assertEqual(gate.validate(CONTRACT,{"schema":"promptvn.module-results.v1","source":{},"results":[]})["verdict"],"BLOCKED")
    def test_unrecognized_contract_fails(self):
        c=dict(CONTRACT);c["schema"]="invalid"
        self.assertEqual(gate.validate(c,{"schema":"promptvn.module-results.v1","source":{},"results":[]})["verdict"],"FAIL")
if __name__=="__main__":unittest.main()
