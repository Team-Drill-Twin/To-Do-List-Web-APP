import os
import unittest
from unittest.mock import MagicMock, patch
from fastapi.testclient import TestClient

PREVIEW_ORIGIN='https://to-do-list-web-app-frontend-git-integration-to-do-list19.vercel.app'
with patch.dict(os.environ, {'APP_ORIGINS':PREVIEW_ORIGIN}):
    from main import PRODUCTION_ORIGIN, app, get_trusted_origins

class BasicRoutes(unittest.TestCase):
    def setUp(self): self.client=TestClient(app)
    def test_health(self):
        r=self.client.get('/api/health')
        self.assertEqual(r.status_code,200)
        self.assertEqual(r.json()['status'],'ok')
    def test_frontend(self):
        r=self.client.get('/login')
        self.assertEqual(r.status_code,200)
        self.assertIn('id="root"',r.text)
    def test_expected_endpoints_registered(self):
        paths=app.openapi()['paths']
        for method,path in [('POST','/api/signup'),('POST','/api/login'),('POST','/api/logout'),
                            ('GET','/api/lists'),('POST','/api/lists/{list_id}/items'),
                            ('PATCH','/api/items/{item_id}'),('DELETE','/api/items/{item_id}')]:
            self.assertIn(method.lower(),paths.get(path,{}),path)
    def test_json_required_for_post(self):
        r=self.client.post('/api/signup',data='email=a')
        self.assertEqual(r.status_code,415)

    def test_production_origin_is_accepted(self):
        origin='https://to-do-list-azure-six-59.vercel.app'
        r=self.client.post('/api/signup',json={},headers={'Origin':origin})
        self.assertEqual(r.status_code,400)
        self.assertEqual(r.headers.get('access-control-allow-origin'),origin)
        self.assertEqual(r.headers.get('access-control-allow-credentials'),'true')

    def test_integration_preview_origin_is_accepted(self):
        r=self.client.post('/api/signup',json={},headers={'Origin':PREVIEW_ORIGIN})
        self.assertEqual(r.status_code,400)
        self.assertEqual(r.headers.get('access-control-allow-origin'),PREVIEW_ORIGIN)
        self.assertEqual(r.headers.get('access-control-allow-credentials'),'true')

    def test_preview_origin_requires_explicit_configuration(self):
        with patch.dict(os.environ, {'APP_ORIGINS':''}):
            self.assertEqual(get_trusted_origins(),[PRODUCTION_ORIGIN])
        with patch.dict(os.environ, {'APP_ORIGINS':PREVIEW_ORIGIN}):
            self.assertEqual(set(get_trusted_origins()),{PRODUCTION_ORIGIN,PREVIEW_ORIGIN})
        with patch.dict(
            os.environ,
            {'APP_ORIGINS':'https://configured.example','APP_ORIGIN':PREVIEW_ORIGIN},
        ):
            self.assertEqual(
                set(get_trusted_origins()),
                {PRODUCTION_ORIGIN,'https://configured.example'},
            )
        with patch.dict(os.environ, {'APP_ORIGIN':PREVIEW_ORIGIN}, clear=True):
            self.assertEqual(set(get_trusted_origins()),{PRODUCTION_ORIGIN,PREVIEW_ORIGIN})

    def test_configured_origins_trim_whitespace_and_trailing_slashes(self):
        with patch.dict(os.environ, {'APP_ORIGINS':' https://preview.example/ , https://other.example '}):
            self.assertEqual(
                set(get_trusted_origins()),
                {PRODUCTION_ORIGIN,'https://preview.example','https://other.example'},
            )

    def test_wildcard_origin_configuration_is_rejected(self):
        for origin in ('*','https://*.example.com'):
            with self.subTest(origin=origin), patch.dict(os.environ, {'APP_ORIGINS':origin}):
                with self.assertRaisesRegex(ValueError,'Wildcard origins are not permitted'):
                    get_trusted_origins()

    def test_malformed_origin_configuration_is_rejected(self):
        for origin in (
            'null',
            'https://example.com/path',
            'https://user@example.com',
            'https://example.com?query=1',
            'https://example.com:',
            'ftp://example.com',
        ):
            with self.subTest(origin=origin), patch.dict(os.environ, {'APP_ORIGINS':origin}):
                with self.assertRaises(ValueError):
                    get_trusted_origins()

    def test_untrusted_origin_is_rejected(self):
        r=self.client.post('/api/signup',json={},headers={'Origin':'https://untrusted.example'})
        self.assertEqual(r.status_code,403)
        self.assertIsNone(r.headers.get('access-control-allow-origin'))

    def test_noncanonical_origin_is_rejected(self):
        r=self.client.post('/api/signup',json={},headers={'Origin':PREVIEW_ORIGIN+'/'})
        self.assertEqual(r.status_code,403)
        self.assertIsNone(r.headers.get('access-control-allow-origin'))

    def test_untrusted_origin_is_rejected_by_cors_preflight(self):
        r=self.client.options(
            '/api/signup',
            headers={
                'Origin':'https://untrusted.example',
                'Access-Control-Request-Method':'POST',
                'Access-Control-Request-Headers':'content-type',
            },
        )
        self.assertEqual(r.status_code,400)
        self.assertIsNone(r.headers.get('access-control-allow-origin'))

    def test_cookie_write_without_origin_is_rejected(self):
        r=self.client.post('/api/reminders',json={},headers={'Cookie':'sid=test-token'})
        self.assertEqual(r.status_code,403)

    def test_bearer_write_without_origin_passes_origin_check(self):
        auth_cursor=MagicMock()
        auth_cursor.fetchone.return_value={'user_id':1}
        reminders_cursor=MagicMock()
        reminders_cursor.fetchone.return_value=None
        with patch('auth.security.database') as auth_database, \
             patch('reminders.routes.database') as reminders_database:
            auth_database.return_value.__enter__.return_value.cursor.return_value=auth_cursor
            reminders_database.return_value.__enter__.return_value.cursor.return_value=reminders_cursor
            r=self.client.post(
                '/api/reminders',
                json={'task_id':1,'remind_at':'2027-01-02T00:00:00Z'},
                headers={'Authorization':'Bearer test-token'},
            )
        self.assertEqual(r.status_code,404)

    def test_invalid_bearer_without_origin_is_rejected(self):
        auth_cursor=MagicMock()
        auth_cursor.fetchone.return_value=None
        with patch('auth.security.database') as auth_database:
            auth_database.return_value.__enter__.return_value.cursor.return_value=auth_cursor
            r=self.client.post(
                '/api/reminders',
                json={'task_id':1,'remind_at':'2027-01-02T00:00:00Z'},
                headers={'Authorization':'Bearer invalid-token'},
            )
        self.assertEqual(r.status_code,401)

    def test_expired_bearer_session_is_rejected(self):
        auth_cursor=MagicMock()
        auth_cursor.fetchone.return_value=None
        with patch('auth.security.database') as auth_database:
            auth_database.return_value.__enter__.return_value.cursor.return_value=auth_cursor
            r=self.client.post(
                '/api/reminders',
                json={'task_id':1,'remind_at':'2027-01-02T00:00:00Z'},
                headers={'Authorization':'Bearer expired-token'},
            )
        self.assertEqual(r.status_code,401)
        query=auth_cursor.execute.call_args.args[0]
        self.assertIn('s.expires_at>UTC_TIMESTAMP()',query)
