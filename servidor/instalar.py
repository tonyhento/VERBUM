#!/usr/bin/env python3
"""Publica o VERBUM na porta 3400. Uso: sudo python3 instalar.py [desfazer]

Mexe só no bloco "server" da porta 3400. Guarda cópia de tudo e, se algo falhar,
devolve como estava. Os outros sites do servidor não são alterados.
"""
import json, os, re, shutil, ssl, subprocess, sys, time, urllib.request

PORTA = '3400'
NGINX = '/etc/nginx'
SNIPPET = NGINX + '/verbum-locations.conf'
DESTINO = '/var/www/verbum-site'
ANTERIOR = DESTINO + '-anterior'
COPIAS = '/var/backups/verbum'
AQUI = os.path.dirname(os.path.abspath(__file__))
BASE = os.path.dirname(AQUI)  # raiz do repositório: publicar/ e servidor-verbum.conf


def parar(msg):
    print('\nPAREI: ' + msg)
    sys.exit(1)


def limpar(t):
    """Troca comentários e textos entre aspas por espaços, sem mudar as posições."""
    return re.sub(r'"(?:\\.|[^"\\])*"|\'(?:\\.|[^\'\\])*\'|(?<!\S)#[^\n]*',
                  lambda m: re.sub(r'[^\n]', ' ', m[0]), t)


def fim_bloco(t, abre):
    n = 0
    for i in range(abre, len(t)):
        n += {'{': 1, '}': -1}.get(t[i], 0)
        if n == 0:
            return i + 1
    parar('não entendi as chaves { } do arquivo do nginx.')


def achar():
    vistos, achados = set(), []
    saida = subprocess.run(['nginx', '-T'], capture_output=True, text=True)
    if saida.returncode:
        parar('o nginx já está com erro antes de começar:\n' + saida.stderr)
    for f in re.findall(r'^# configuration file (.+):$', saida.stdout, re.M):
        r = os.path.realpath(f)
        if r in vistos:
            continue
        vistos.add(r)
        t = open(r, encoding='utf-8').read()
        c = limpar(t)
        for m in re.finditer(r'(?<![\w$])server\s*\{', c):
            z = fim_bloco(c, m.end() - 1)
            if re.search(r'\blisten\s+(?:[^\s;]*:)?' + PORTA + r'[\s;]', c[m.end():z]):
                achados.append((r, m.end(), z - 1))
    if len(achados) != 1:
        parar('esperava 1 bloco "server" na porta %s e achei %d: %s' % (PORTA, len(achados), achados))
    return achados[0]


def novo_bloco(corpo):
    """Tira root, index, try_files e os location antigos; mantém listen, ssl e o resto."""
    c, i, cortes = limpar(corpo), 0, []
    while i < len(c):
        m = re.compile(r'[^\s;{}][^;{}]*').search(c, i)
        if not m:
            break
        fim = m.end()
        nome = m[0].split()[0]
        # chaves dentro de expressão regular entre aspas já foram apagadas por limpar()
        z = fim_bloco(c, fim) if c[fim:fim + 1] == '{' else fim + 1
        if nome in ('location', 'root', 'index', 'try_files') or 'verbum-locations.conf' in m[0]:
            cortes.append((m.start(), z))
        i = z
    for a, z in reversed(cortes):
        corpo = corpo[:a] + corpo[z:]
    corpo = re.sub(r'\n(?:[ \t]*\n)+', '\n', corpo).rstrip()
    return corpo + '\n\n    root %s;\n    include %s;\n' % (DESTINO, SNIPPET)


def nginx_ok():
    r = subprocess.run(['nginx', '-t'], capture_output=True, text=True)
    return r.returncode == 0, r.stderr


def recarregar():
    subprocess.run(['systemctl', 'reload', 'nginx'] if shutil.which('systemctl') and os.path.isdir('/run/systemd/system')
                   else ['nginx', '-s', 'reload'], check=True)
    time.sleep(2)


def abrir(caminho, esquema):
    ctx = ssl.create_default_context()
    ctx.check_hostname, ctx.verify_mode = False, ssl.CERT_NONE  # conferência local, em 127.0.0.1
    op = urllib.request.build_opener(urllib.request.ProxyHandler({}), urllib.request.HTTPSHandler(context=ctx))
    r = op.open('%s://127.0.0.1:%s%s' % (esquema, PORTA, caminho), timeout=10)
    return r.headers, r.read()


def conferir(esquema):
    falhas = []

    def ver(nome, caminho, teste):
        try:
            ok = teste(*abrir(caminho, esquema))
        except Exception as e:
            ok, nome = False, '%s (%s)' % (nome, e)
        print(('  ok    ' if ok else '  FALHA ') + nome)
        if not ok:
            falhas.append(nome)

    wasm = next((os.path.relpath(os.path.join(d, f), DESTINO) for d, _, fs in os.walk(DESTINO + '/app')
                 for f in fs if f.endswith('.wasm')), 'app/faltou.wasm')
    ver('site de apresentação', '/', lambda h, b: b'id="baixar"' in b)
    ver('app em /app/', '/app/', lambda h, b: b'id="root"' in b
        and h.get('Cross-Origin-Embedder-Policy') == 'require-corp'
        and h.get('Cross-Origin-Opener-Policy') == 'same-origin')
    ver('telas internas do app', '/app/perfil', lambda h, b: b'id="root"' in b)
    ver('banco da Bíblia', '/' + wasm, lambda h, b: h.get_content_type() == 'application/wasm')
    ver('instalação no celular', '/app/manifest.webmanifest', lambda h, b: json.loads(b)['start_url'] == '/app/')
    ver('uso sem internet', '/app/sw.js', lambda h, b: 'javascript' in h.get_content_type())
    return falhas


def desfazer(pasta):
    info = json.load(open(pasta + '/info.json'))
    shutil.copy2(pasta + '/nginx.conf', info['arquivo'])
    if os.path.exists(pasta + '/locations.conf'):
        shutil.copy2(pasta + '/locations.conf', SNIPPET)
    if info['tinha_site'] and os.path.isdir(ANTERIOR):
        shutil.rmtree(DESTINO, ignore_errors=True)
        os.rename(ANTERIOR, DESTINO)
    ok, erro = nginx_ok()
    if not ok:
        parar('não consegui voltar. A cópia está em %s\n%s' % (pasta, erro))
    recarregar()
    print('Voltou como estava antes.')


def main():
    if os.geteuid() != 0:
        parar('rode com sudo.')
    if 'desfazer' in sys.argv:
        copias = sorted(os.listdir(COPIAS)) if os.path.isdir(COPIAS) else []
        if not copias:
            parar('não há cópia para voltar.')
        desfazer(os.path.join(COPIAS, copias[-1]))
        os.rename(os.path.join(COPIAS, copias[-1]), COPIAS + '-desfeito-' + copias[-1])
        return
    if not os.path.isfile(BASE + '/publicar/app/index.html'):
        parar('a pasta "publicar" não está no repositório.')

    arquivo, a, z = achar()
    texto = open(arquivo, encoding='utf-8').read()
    esquema = 'https' if re.search(r'\bssl\b|ssl_certificate', limpar(texto[a:z])) else 'http'
    print('Bloco da porta %s: %s' % (PORTA, arquivo))

    pasta = os.path.join(COPIAS, time.strftime('%Y%m%d-%H%M%S'))
    os.makedirs(pasta)
    os.chmod(COPIAS, 0o700)
    shutil.copy2(arquivo, pasta + '/nginx.conf')
    if os.path.exists(SNIPPET):
        shutil.copy2(SNIPPET, pasta + '/locations.conf')
    tinha = os.path.isdir(DESTINO)
    json.dump({'arquivo': arquivo, 'tinha_site': tinha}, open(pasta + '/info.json', 'w'))
    print('Cópia de segurança: ' + pasta)

    novo = DESTINO + '-novo'
    shutil.rmtree(novo, ignore_errors=True)
    os.makedirs(os.path.dirname(DESTINO), exist_ok=True)
    shutil.copytree(BASE + '/publicar', novo)
    for d, _, fs in os.walk(novo):
        os.chmod(d, 0o755)
        for f in fs:
            os.chmod(os.path.join(d, f), 0o644)
    if tinha:
        shutil.rmtree(ANTERIOR, ignore_errors=True)
        os.rename(DESTINO, ANTERIOR)
    os.rename(novo, DESTINO)

    try:
        shutil.copyfile(BASE + '/servidor-verbum.conf', SNIPPET)
        os.chmod(SNIPPET, 0o644)
        with open(arquivo, 'w', encoding='utf-8') as f:
            f.write(texto[:a] + novo_bloco(texto[a:z]) + texto[z:])
        ok, erro = nginx_ok()
        if not ok:
            raise RuntimeError(erro)
        recarregar()
        print('Conferindo:')
        falhas = conferir(esquema)
        if falhas:
            raise RuntimeError('não passou: ' + ', '.join(falhas))
    except Exception as e:
        print('\nAlgo deu errado, vou voltar como estava:\n%s' % e)
        desfazer(pasta)
        sys.exit(1)
    print('\nPRONTO: https://hentony.duckdns.org:%s/' % PORTA)
    print('Para voltar atrás: sudo python3 %s desfazer' % os.path.abspath(__file__))


main()
