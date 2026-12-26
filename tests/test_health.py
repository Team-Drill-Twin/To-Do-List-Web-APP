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
        pairs={(tuple(sorted(route.methods)),route.path) for route in app.routes if hasattr(route,'methods')}
        for method,path in [('POST','/api/signup'),('POST','/api/login'),('POST','/api/logout'),
                            ('GET','/api/lists'),('POST','/api/lists/{list_id}/items'),
                            ('PATCH','/api/items/{item_id}'),('DELETE','/api/items/{item_id}')]:
            self.assertTrue(any(path==p and method in m for m,p in pairs),path)
    def test_json_required_for_post(self):
        r=self.client.post('/api/signup',data='email=a')
        self.assertEqual(r.status_code,415)
