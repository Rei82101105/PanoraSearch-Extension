SITES = {
    'google': ('www.google.com', '<div id="main"><div id="cnt"><div id="rcnt"><div id="center_col"><div id="rso">{}</div>{}</div></div></div></div>',
               '<div class="MjjYud"><div class="A6K0A"><div class="vt6azd"><a class="zReHs" href="{url}"><h3>{title}</h3></a>{body}</div></div></div>', 'id="pnnext"'),
    'baidu': ('www.baidu.com', '<div id="wrapper"><div id="container"><div id="content_left">{}</div><div id="page">{}</div></div></div>',
              '<div class="result c-container" srcid="1"><h3 class="t"><a href="{url}">{title}</a></h3>{body}</div>', 'class="n"'),
    'bing': ('www.bing.com', '<div id="b_content"><ol id="b_results">{}<li class="b_pag">{}</li></ol></div>',
             '<li class="b_algo"><h2><a href="{url}">{title}</a></h2><cite>site{i}.example</cite>{body}</li>', 'class="sb_pagN"'),
}


def results(site, first=0, count=8, more=2):
    host, wrapper, item, link = SITES[site]
    cards = ''.join(item.format(i=i, url=f'https://site{i}.example/doc', title=f'网页搜索指南 · {i}',
                                body='<p>示例结果，包含摘要、链接和来源。</p>') for i in range(first, first+count))
    next_link = f'<a {link} href="?q=test&amp;page={more}">下一页</a>' if more else ''
    return '<!doctype html><meta charset=utf-8><style>body{margin:0;font:16px sans-serif}ol{list-style:none}p{margin:0 0 24px}h2,h3{font-size:18px}a{color:#1648a0}</style><body>' + wrapper.format(cards, next_link)
