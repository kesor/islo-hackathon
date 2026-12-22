import sys,re,html,subprocess
name,url=sys.argv[1],sys.argv[2]
out="/home/evgeny/src/att-pitch/research/text/sources/%s.txt"%name
r=subprocess.run(["curl","-sL","-m","40","-A","Mozilla/5.0 (X11; Linux x86_64) Firefox/130.0",url],capture_output=True)
b=r.stdout
if b[:4]==b"%PDF":
    open("/tmp/_f.pdf","wb").write(b)
    t=subprocess.run(["nix","shell","nixpkgs#poppler-utils","-c","pdftotext","-layout","/tmp/_f.pdf","-"],capture_output=True,text=True).stdout
else:
    t=b.decode("utf8","replace")
    t=re.sub(r"(?is)<(script|style|noscript|svg)[^>]*>.*?</\1>"," ",t)
    t=re.sub(r"(?i)</(p|div|li|h\d|tr|br|section)>|<br\s*/?>","\n",t)
    t=re.sub(r"<[^>]+>"," ",t); t=html.unescape(t)
    t=re.sub(r"[ \t]+"," ",t); t=re.sub(r"\n\s*\n+","\n\n",t)
open(out,"w").write("URL: "+url+"\n\n"+t)
print(name,len(t))
