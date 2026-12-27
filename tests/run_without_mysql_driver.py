"""Local smoke test helper only; not a replacement for MySQL integration tests."""
import sys, types, unittest
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
mysql = types.ModuleType('mysql'); connector = types.ModuleType('mysql.connector')
class IntegrityError(Exception):pass
connector.IntegrityError = IntegrityError
connector.connect = lambda **kwargs: (_ for _ in ()).throw(RuntimeError('No MySQL connection available'))
mysql.connector = connector
sys.modules['mysql'] = mysql;sys.modules['mysql.connector']=connector
pwdlib = types.ModuleType('pwdlib'); class_def = type('PasswordHash',(),{'recommended':staticmethod(lambda :type('Hashed',(),{'hash':lambda s,v:'test','verify':lambda s,v,h:True})())})
pwdlib.PasswordHash=class_def
sys.modules['pwdlib']=pwdlib
suite=unittest.defaultTestLoader.discover('tests',pattern='test_health.py')
result=unittest.TextTestRunner(verbosity=2).run(suite)
raise SystemExit(0 if result.wasSuccessful() else 1)
