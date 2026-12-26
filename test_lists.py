import os, sqlite3, tempfile, unittest, lists


class ListsTest(unittest.TestCase):
    def test_lists_items_and_privacy(self):
        c = sqlite3.connect(":memory:")
        lists.init(c)
        go = lambda uid, m, p, d={}: lists.handle(c, uid, m, p, d)[0]
        go(1, "POST", "/api/lists", {"name": "Home"})
        go(1, "POST", "/api/lists/1/items", {"text": "milk"})
        go(1, "PATCH", "/api/items/1", {"done": True})
        self.assertTrue(go(1, "GET", "/api/lists")[0]["items"][0]["done"])
        self.assertEqual(go(2, "GET", "/api/lists"), [])
        with self.assertRaises(lists.Fail):
            go(2, "DELETE", "/api/lists/1")
        go(1, "DELETE", "/api/lists/1")
        self.assertEqual(go(1, "GET", "/api/lists"), [])

    def test_bad_input_and_delete_on_new_connection(self):
        path = os.path.join(tempfile.mkdtemp(), "t.db")
        c = lists.connect(path)
        lists.init(c)
        for bad in ([1], {"name": "\ud800"}):
            with self.assertRaises(lists.Fail) as e:
                lists.handle(c, 1, "POST", "/api/lists", bad)
            self.assertEqual(e.exception.code, 400)
        lists.handle(c, 1, "POST", "/api/lists", {"name": "a"})
        lists.handle(c, 1, "POST", "/api/lists/1/items", {"text": "x"})
        c.commit()
        c.close()
        c = sqlite3.connect(path)  # deliberately without the setting
        lists.handle(c, 1, "DELETE", "/api/lists/1", {})
        self.assertEqual(c.execute("SELECT COUNT(*) FROM items").fetchone()[0], 0)
        self.assertEqual(lists.connect(path).execute("PRAGMA foreign_keys").fetchone()[0], 1)


unittest.main()
