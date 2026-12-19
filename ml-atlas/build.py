"""Rebuild the conference metadata in the sibling folders using Python 3.10+.
    python build.py [input-cache]
Only bibliographic metadata (title, year, byline, source link) is distributed.
Sources: Fabian Schaipp's ml-bib (CC0), and public OpenReview information via
Yupu Wang's paper-hub. Archive versions are pinned below.
"""
from pathlib import Path
from collections import Counter
from urllib.request import urlopen
from urllib.parse import urlsplit
import sys, json, re, unicodedata as ud, html, hashlib

root=Path(__file__).resolve().parent
cache=Path(sys.argv[1] if len(sys.argv)>1 else 'ml-input')
cache.mkdir(exist_ok=True, parents=True)
bibref='89e52acde20501852a2e4d684759a26098b57e8c'
phref='c7388cc17e3ff4559a2e538c090f7f184faf775a9'
labels={'icml':'ICML','iclr':'ICLR','neurips':'NeurIPS'}
topics=[
 ('语言模型','language model|language models|language modeling|language modelling|llm|llms|mllm|mllms|gpt|chatgpt|bert'),
 ('强化学习','reinforcement learning|rl|policy gradient|policy gradients|q learning|markov decision process|markov decision processes|policy optimization|reward learning|rlhf'),
 ('扩散模型','diffusion|diffusions|denoising diffusion|score based generative|diffusion models'),
 ('优化方法','optimization|optimisation|optimizer|optimizers|gradient descent|stochastic gradient|sgd|convex|nonconvex|non convex|gradient methods'),
 ('图学习','graph|graphs|gnn|gnns|graphical models|graphical model'),
 ('泛化与分布外','generalization|generalisation|generalize|generalise|out of distribution|distribution shift|domain adaptation|domain generalization|ood'),
 ('隐私与联邦','privacy|private|federated|federation|unlearning|membership inference'),
 ('对抗与鲁棒性','adversarial|robust|robustness|adversarially|attacks|attack|backdoor|jailbreak|poisoning'),
 ('贝叶斯方法','bayes|bayesian|posterior|gaussian process|gaussian processes|variational inference|mcmc|monte carlo'),
 ('表征学习','representation|representations|feature learning|disentanglement|disentangled'),
 ('自监督与对比','self supervised|self supervision|contrastive|unsupervised|masked autoencoder|masked autoencoders|simclr'),
 ('注意力与架构','attention|transformer|transformers|vit|vision transformers|self attention|architecture search|mamba'),
 ('多模态学习','multimodal|multi modal|vision language|text to image|image text|cross modal|crossmodal|audio visual|visual language'),
 ('视觉与影像','image|images|visual|vision|video|videos|3d|scene|scenes|segmentation|object detection|point cloud|point clouds'),
 ('生成对抗网络','gan|gans|generative adversarial|stylegan|cyclegan|wgan'),
 ('因果推断','causal|causality|counterfactual|counterfactuals|causally|causalities'),
 ('序列与时序','time series|temporal|forecasting|sequence|sequences|sequential|recurrent|rnn|rnns|lstm'),
 ('博弈与多智能体','game|games|multi agent|multiagent|multi agents|nash|auction|auctions|mechanism design'),
 ('样本效率与迁移','few shot|zero shot|one shot|transfer learning|meta learning|sample efficient|sample efficiency|semi supervised|active learning'),
 ('神经科学','cortex|cortical|brain|neuroscience|neuronal|synaptic|synapses|fmri|neural coding|spiking|neurons|eeg|retina'),
 ('核方法与支持向量机','kernel|kernels|support vector|svm|svms|rkhs'),
 ('学习理论','regret|sample complexity|bounds|bound|pac|pac bayes|theory|theoretical|convergence|lower bounds|complexity'),
 ('压缩与加速','distillation|compression|pruning|sparsification|quantization|quantisation|low rank|efficient inference|acceleration'),
 ('评测与基准','benchmark|benchmarks|benchmarking|evaluation|evaluating|evaluate|evaluations|datasets|dataset'),
 ('科学与医疗','molecule|molecules|molecular|proteins|protein|drug|drugs|medical|clinical|genomic|genomics|biological|biomedical|physics|chemical|climate'),
 ('可解释性与公平','interpretable|interpretability|explanations|explanation|explainable|explaining|fairness|fair|transparency|attribution')
]
topics=[dict(name=name,terms=words.split('|')) for name,words in topics]
lexicon={}
for i,group in enumerate(topics):
    for term in group['terms']: lexicon[term]=lexicon.get(term,0)|(1<<i)
def classify(title):
    words=re.findall('[a-z0-9]+',title.lower()); mask=0
    for i in range(len(words)):
        for j in range(1,min(4,len(words)-i)+1):
            mask|=lexicon.get(' '.join(words[i:i+j]),0)
    return mask
accents={"'":'\u0301','"':'\u0308','`':'\u0300','^':'\u0302','c':'\u0327','~':'\u0303','v':'\u030C','u':'\u0306','r':'\u030a','H':'\u030b','k':'\u0328','.':'\u0307','=':'\u0304'}
symbols={'textquotesingle':"'",'textasciigrave':"'",'textquotedblleft':'“','textquotedblright':'”','textdegree':'°','textendash':'–','textemdash':'—','texttimes':'×','texttrademark':'™','textdollar':'','i':'i','o':'ø','l':'ł','L':'Ł','ae':'æ','ss':'ß','aa':'å','dh':'ð','DH':'Ð','DJ':'Đ','dj':'đ','O':'Ø','AE':'Æ','ell':'ℓ','infty':'∞','lambda':'λ','alpha':'α','epsilon':'ε','pi':'π','sigma':'σ','Delta':'Δ','Omega':'Ω','mu':'μ','tau':'τ','mathbb':'','mathrm':'','mathbf':'','text':'','mathcal':'','textit':'','textbf':'','lbrace':'','rbrace':'','mbox':'','vert':'|'}
def tidy(s):
    s=html.unescape(s).replace(r'\textbackslash ',chr(92)).replace(r'\textbackslash{}',chr(92))
    s=s.replace(r'\i{}','i').replace(r'\i ','i')
    s=re.sub(r"""\\(['"`^c~vurHk.=])(?:\{\\?([a-zA-Z])\}|\s+([a-zA-Z])|([a-zA-Z])\b)""",lambda m: (m[2] or m[3] or m[4])+accents[m[1]],s)
    s=re.sub(r'\\([A-Za-z]+)(?:\{\}| )?',lambda m:symbols.get(m[1],m[1]+' '),s)
    s=s.replace(r'\(','').replace(r'\)','').translate(str.maketrans('','','{}$'+chr(92)))
    return ud.normalize('NFC',' '.join(s.split())).strip()
def name(n):
    n=tidy(n).strip(' ,')
    if n=='Ali Rasekh, Leibniz University Hannover, L3S Research Center':return 'Ali Rasekh'
    if n=='Choo, XianJun, Davin':return 'Davin XianJun Choo'
    suffix=re.fullmatch(r'([^,]+), (Jr\.|Sr\.|III|IV|MD), (.+)',n)
    if suffix:return f'{suffix[3]} {suffix[1]} {suffix[2]}'
    if ',' in n:
        family,first=n.split(',',1)
        if family.strip()==first.strip():return family.strip()
        n=first.strip()+' '+family.strip()
    return ' '.join(n.split()).strip(' ,')
def readurl(url):
    with urlopen(url,timeout=120) as response:return response.read()
def emit(data):
    return json.dumps(data,ensure_ascii=False,separators=(',',':'))
def records(k):
    file=cache/(k+'.bib')
    if not file.exists():file.write_bytes(readurl(f'https://raw.githubusercontent.com/fabian-sp/ml-bib/{bibref}/bib/{k}.bib'))
    chunks=re.split(r'(?im)^@',file.read_text())[1:]
    for chunk in chunks:
        if not chunk.lower().startswith('inproceedings{'):continue
        fields=dict(re.findall(r'(?ms)^\s*(year|author|title|url)\s*=\s*\{(.*?)\},?\s*(?=\n\s*(?:\w+\s*=|\}))',chunk))
        y=int(fields['year'])
        if k=='iclr' and y==2025:continue
        title=tidy(fields['title'])
        byline=fields['author'].replace('Fan, Jiaojiao, Taghvaei, Amirhossein','Fan, Jiaojiao and Taghvaei, Amirhossein')
        names=[name(a) for a in re.split(r'\s+and\s+',byline.strip()) if a.strip()]
        link=fields['url'].replace(chr(92),'').replace('http://','https://')
        yield y,title,names,link
    if k=='iclr':
        file=cache/'iclr2025.json'
        if not file.exists():
            data=json.loads(readurl(f'https://raw.githubusercontent.com/Yupu-Wang/paper-hub/{phref}/data/raw/iclr-2025.json'))
            file.write_text(emit([[p['title'],p['authors'],p['url'],p['presentation']] for p in data['papers']]))
        for title,names,url,_ in json.loads(file.read_text()):
            yield 2025,tidy(title),[name(n) for n in names if n.strip()],url

def shard(folder,kind,data):
    out=[];buf=[];length=0
    def flush():
        s='['+','.join(buf)+']'
        key=hashlib.sha256(s.encode()).hexdigest()[:10]
        f=f'{kind}-{len(out)+1}.{key}.json'
        (folder/f).write_text(s)
        out.append(f)
    for item in data:
        line=emit(item)
        if length+len(line)>710000:flush();buf=[];length=0
        buf.append(line);length+=len(line)+1
    if buf:flush()
    return out

compare=[]
for key,venue in labels.items():
    raw=list(records(key));rows=[];seen=set();names={};authors=[];urls=set()
    for yr,title,by,url in sorted(raw,key=lambda x:(x[0],x[1].casefold())):
        assert title and urlsplit(url).hostname in ('openreview.net','arxiv.org','proceedings.neurips.cc','proceedings.mlr.press'), (yr,title,url)
        sig=(yr,title.casefold(),tuple(n.casefold() for n in by))
        if sig in seen or url in urls:
            print('duplicate',key,yr,title[:120]);continue
        seen.add(sig);urls.add(url)
        ids=[]
        for n in by:
            if not n:continue
            tag=n.casefold()
            if tag not in names:names[tag]=len(authors);authors.append(n)
            if names[tag] not in ids:ids.append(names[tag])
        rows.append([yr,title,ids,url,classify(title)])
    years=sorted(set(r[0] for r in rows))
    assert years==list(range(years[0],2026))
    stats=[];seenAuthors=set();annual=[];cum=0;covered=0
    for y in years:
        paper=[p for p in rows if p[0]==y]
        counts=[sum(bool(p[4]&(1<<i)) for p in paper) for i in range(len(topics))]
        stats.append([y,len(paper),counts])
        seenAuthors.update(a for p in paper for a in p[2]);cum+=len(paper)
        covered+=sum(bool(p[4]) for p in paper)
        annual.append([y,cum,len(seenAuthors),covered])
    compare.append(dict(key=key,name=venue,rows=stats))
    folder=root.parent/key;folder.mkdir(exist_ok=True)
    manifest=dict(key=key,name=venue,first=years[0],last=years[-1],annual=annual,missing=sum(not p[2] for p in rows),dedup=len(raw)-len(rows),paperFiles=shard(folder,'papers',rows),authorFiles=shard(folder,'names',authors))
    if key=='iclr':
        tags={url:typ[0] for title,by,url,typ in json.loads((cache/'iclr2025.json').read_text())}
        manifest['presentations']=''.join(tags[r[3]] if r[0]==2025 else '-' for r in rows)
        assert Counter(manifest['presentations'])=={'-':7678,'p':3110,'s':380,'o':213}
    (folder/'manifest.js').write_text('window.ML_DATA='+emit(manifest)+';\n')
    print(venue,annual[-1],'missing',manifest['missing'],'counts',[a[1] for a in stats], 'sources',Counter(urlsplit(p[3]).hostname for p in rows))
    print('top authors',[(authors[j],c) for j,c in Counter(i for p in rows for i in p[2]).most_common(6)])
    print('longest',max((len(s),s[:60]) for s in authors), max((len(r[1]),r[1][:60]) for r in rows))
    print('topics25',[(t['name'],stats[-1][2][i]) for i,t in enumerate(topics)])
    print('tracks',Counter(p[3].split('-Paper')[-1][:-4] for p in rows if key=='neurips' and p[0]>=2022))
(root/'summary.js').write_text('window.ML_SUMMARY='+emit(dict(topics=topics,compare=compare,bibref=bibref,phref=phref))+';\n')
