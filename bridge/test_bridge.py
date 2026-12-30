import unittest
from aiohttp.test_utils import TestClient, TestServer
from pytboss import PitBoss
from pytboss.testing import temperatures_frame, status_frame
from server import make_app, readings


class Transport:
    def set_state_callback(self, callback): pass
    def set_vdata_callback(self, callback): pass

    def __init__(self):
        self.calls = 0

    async def connect(self):
        pass

    async def disconnect(self):
        pass

    async def send_command(self, method, params):
        assert method == "PB.GetState"
        self.calls += 1
        spec = self.grill.spec
        return {"sc_11": status_frame(spec, moduleIsOn=True),
                "sc_12": temperatures_frame(spec, grillTemp=224, p1Temp=135, isFahrenheit=True)}


class BridgeTest(unittest.IsolatedAsyncioTestCase):
    async def test_api(self):
        transport = Transport()
        def create():
            transport.grill = PitBoss(transport, "PBV4PS2")
            return transport.grill
        token = "t" * 40
        app = make_app(token, create, "PBV4PS2")
        async with TestClient(TestServer(app)) as client:
            url = "/v1/readings"
            self.assertEqual((await client.get(url)).status, 401)
            self.assertEqual((await client.post(url)).status, 405)
            for _ in range(2):
                r = await client.get(url, headers={"Authorization": "Bearer " + token})
                self.assertEqual(r.status, 200)
                data = (await r.json())["readings"]
                self.assertEqual([x["value"] for x in data[:2]], [224, 135])
                self.assertEqual(len(data), 3)
            self.assertEqual(transport.calls, 1)

    def test_missing(self):
        self.assertFalse(readings({"isFahrenheit": True,"p1Temp":None},"A",1,0))
        self.assertFalse(readings({"grillTemp":20},"A",1,0))
        self.assertFalse(readings({"isFahrenheit":True,"moduleIsOn":False,"grillTemp":100},"A",1,0))
        self.assertEqual(readings({"isFahrenheit":False,"p1Temp":32},"A",1,0)[0]["unit"],"C")
