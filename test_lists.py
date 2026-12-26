"""Run against a TEST database: set MYSQL_HOST, MYSQL_USER, MYSQL_PASSWORD, MYSQL_TEST_DATABASE."""
import os, random, unittest, pymysql, lists


def connect():
    return pymysql.connect(host=os.environ["MYSQL_HOST"], user=os.environ["MYSQL_USER"],
                           password=os.environ["MYSQL_PASSWORD"],
                           database=os.environ["MYSQL_TEST_DATABASE"], charset="utf8mb4")


class ListsTest(unittest.TestCase):
    def test_everything(self):
        c = connect()
        lists.init(c)
        me = random.randint(10**6, 10**9)
        go = lambda uid, m, p, d={}: lists.handle(c, uid, m, p, d)[0]
        for bad in ([1], {"name": "\ud800"}):
            with self.assertRaises(lists.Fail):
                go(me, "POST", "/api/lists", bad)
        go(me, "POST", "/api/lists", {"name": "Home"})
        lid = go(me, "GET", "/api/lists")[0]["id"]
        go(me, "POST", f"/api/lists/{lid}/items", {"text": "milk"})
        iid = go(me, "GET", "/api/lists")[0]["items"][0]["id"]
        go(me, "PATCH", f"/api/items/{iid}", {"done": True})
        self.assertTrue(go(me, "GET", "/api/lists")[0]["items"][0]["done"])
        with self.assertRaises(lists.Fail):
            go(me + 1, "DELETE", f"/api/lists/{lid}")
        go(me, "DELETE", f"/api/lists/{lid}")
        self.assertEqual(go(me, "GET", "/api/lists"), [])
        c.rollback()
        c.close()


unittest.main()
