#!/usr/bin/env python3
"""Dependency-free local static host. Binds to this computer only."""
import argparse, functools, http.server, pathlib, threading, webbrowser

def main():
    parser=argparse.ArgumentParser()
    parser.add_argument('--port',type=int,default=8765)
    parser.add_argument('--no-browser',action='store_true')
    args=parser.parse_args()
    root=pathlib.Path(__file__).resolve().parents[1]/'public'
    if not (root/'index.html').exists():
        raise SystemExit('Built files missing. Use the complete ZIP, or run npm run build.')
    http.server.SimpleHTTPRequestHandler.extensions_map.update({'.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.webp':'image/webp','.woff2':'font/woff2'})
    handler=functools.partial(http.server.SimpleHTTPRequestHandler,directory=str(root))
    try:
        server=http.server.ThreadingHTTPServer(('127.0.0.1',args.port),handler)
    except OSError as error:
        raise SystemExit('Port is in use. Close the previous server or use --port 8766. '+str(error))
    url='http://127.0.0.1:%d/'%args.port
    print('GRE Fieldnotes offline: '+url+'\nKeep this window open. Ctrl+C to stop.',flush=True)
    if not args.no_browser:threading.Timer(.6,lambda:webbrowser.open(url)).start()
    try:server.serve_forever()
    except KeyboardInterrupt:pass
    finally:server.server_close()

if __name__=='__main__':main()
