import unittest
from fastapi.testclient import TestClient
from main import app

class BasicRoutes(unittest.TestCase):
    def setUp(self): self.client=TestClient(app)
    def test_health(self):
        r=self.client.get('/api/health')
        self.assertEqual(r.status_code,200)
        self.assertEqual(r.json()['status'],'ok')
    def test_frontend(self):
        r=self.client.get('/login')
        self.assertEqual(r.status_code,200)
        self.assertIn('To-Do Lists',r.text)
    def test_expected_endpoints_registered(self):
        schema = self.client.app.openapi()
        paths = schema.get("paths", {})
        for method, path in [('post', '/api/signup'), ('post', '/api/login'), ('post', '/api/logout'),
                             ('get', '/api/lists'), ('post', '/api/lists/{list_id}/items'),
                             ('patch', '/api/items/{item_id}'), ('delete', '/api/items/{item_id}')]:
            self.assertIn(path, paths, path)
            self.assertIn(method, paths[path], f"{method.upper()} {path}")
    def test_json_required_for_post(self):
        r=self.client.post('/api/signup',data='email=a')
        self.assertEqual(r.status_code,415)
