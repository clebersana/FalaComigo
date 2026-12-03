"""
Servidor HTTP simples para servir o Player de Teste de Áudio e os assets do projeto
"""
import http.server
import socketserver
import os

PROJECT_ROOT = os.path.dirname(os.path.abspath(__file__))
PORT = 7890

os.chdir(PROJECT_ROOT)

class CORSHandler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET')
        self.send_header('Cache-Control', 'no-store, no-cache, must-revalidate')
        super().end_headers()
    
    def log_message(self, format, *args):
        pass  # Silencia logs no console

print(f"Servidor iniciado em http://localhost:{PORT}")
print(f"Servindo arquivos de: {PROJECT_ROOT}")

with socketserver.TCPServer(("", PORT), CORSHandler) as httpd:
    httpd.serve_forever()
