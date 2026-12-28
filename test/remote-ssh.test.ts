import { describe,it,expect,afterEach,vi } from 'vitest';
import { spawn } from 'node:child_process';
import { Readable } from 'node:stream';
import { mkdtemp, mkdir, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { SshConnector,createSshConnector,shellQuote,type SshRunner } from '../src/host/remote/ssh';
import { discoverSshHosts } from '../src/host/remote/ssh-config';
const dirs:string[]=[];
afterEach(async()=>{for(const dir of dirs.splice(0))await rm(dir,{recursive:true,force:true});});
async function sshHome(){const home=await mkdtemp(join(tmpdir(),'cs-ssh-config-'));dirs.push(home);return home;}
function runner(code:string,onArgs?:(args:string[])=>void):SshRunner{return (_file,args)=>{onArgs?.(args);return spawn(process.execPath,['-e',code],{stdio:['pipe','pipe','pipe']});};}
describe('independent SSH connector',()=>{
  it('validates explicit alias, options and quotes shell values',()=>{
    for(const sshAlias of ['','-option','x;touch evil','user@host','x\n'])expect(()=>new SshConnector({sshAlias})).toThrow();
    expect(()=>new SshConnector({sshAlias:'devbox',connectTimeoutSeconds:0})).toThrow();
    expect(shellQuote("a'b;$(whoami)")).toBe("'a'\"'\"'b;$(whoami)'");expect(()=>shellQuote('a\0')).toThrow();
  });
  it('preserves standard authentication and strict host checking; streams input and exit code',async()=>{
    let args:string[]=[];const ssh=new SshConnector({sshAlias:'devbox_sg',runner:runner("process.stdin.pipe(process.stdout);process.stderr.write('err');process.exitCode=7",a=>args=a)});
    const result=await ssh.exec('printf safe',{stdin:Readable.from(['hello',' world'])});expect(result).toEqual({stdout:'hello world',stderr:'err',exitCode:7});
    expect(args).toContain('BatchMode=yes');expect(args).toContain('StrictHostKeyChecking=yes');expect(args).toContain('ConnectTimeout=15');expect(args.slice(-3)).toEqual(['--','devbox_sg','printf safe']);expect(args.join(' ')).not.toMatch(/Password|IdentityFile|GSSAPI|StrictHostKeyChecking=no/);await ssh.closeLocal();
  });
  it('times out and terminates only owned execution',async()=>{const ssh=new SshConnector({sshAlias:'devbox',runner:runner('setInterval(()=>{},1000)')});await expect(ssh.exec('slow',{timeoutMs:30})).rejects.toMatchObject({code:'SSH_TIMEOUT'});await ssh.closeLocal();});
  it('bounds combined output and validates command options',async()=>{const ssh=new SshConnector({sshAlias:'devbox',runner:runner("process.stdout.write('1234567890');setInterval(()=>{},1000)")});await expect(ssh.exec('large',{maxOutputBytes:5})).rejects.toMatchObject({code:'SSH_OUTPUT_LIMIT'});await expect(ssh.exec('')).rejects.toMatchObject({code:'INVALID_INPUT'});expect(()=>ssh.exec('x',{timeoutMs:0})).toThrow();await ssh.closeLocal();});
  it('closes local processes without invoking remote stop',async()=>{const ssh=new SshConnector({sshAlias:'devbox',runner:runner('setInterval(()=>{},1000)')});const pending=ssh.exec('remote-observer');await ssh.closeLocal();expect((await pending).exitCode).toBe(255);await ssh.closeLocal();expect(()=>ssh.exec('x')).toThrow(/关闭/);});
  it('opens loopback-only forwarding and cleans its process idempotently',async()=>{let args:string[]=[];const ssh=new SshConnector({sshAlias:'devbox',runner:(_f,a)=>{args=a;const forward=a[a.indexOf('-L')+1],port=Number(forward.split(':')[1]);return spawn(process.execPath,['-e',"require('node:net').createServer(s=>s.end()).listen(Number(process.argv[1]),'127.0.0.1')",String(port)],{stdio:['pipe','pipe','pipe']});}});
    const tunnel=await ssh.openLoopbackTunnel(12345);expect(new URL(tunnel.url).hostname).toBe('127.0.0.1');expect(args).toContain('ExitOnForwardFailure=yes');expect(args[args.indexOf('-L')+1].split(':').filter((_,i)=>i!==1)).toEqual(['127.0.0.1','127.0.0.1','12345']);await tunnel.close();await tunnel.close();await ssh.closeLocal();await expect(ssh.openLoopbackTunnel(0)).rejects.toThrow();
  });
  it('reports tunnel subprocess failure without remote service changes',async()=>{const ssh=new SshConnector({sshAlias:'devbox',runner:runner('process.exit(1)')});await expect(ssh.openLoopbackTunnel(1)).rejects.toMatchObject({code:'SSH_TUNNEL_FAILED'});await ssh.closeLocal();});
  it('constructs default transport without initiating SSH',async()=>{const ssh=createSshConnector({sshAlias:'devbox'});await ssh.closeLocal();});
  it('reports process spawn errors for exec and tunnel',async()=>{const fail:SshRunner=()=>spawn('__creator_studio_nonexistent_executable__',[],{stdio:['pipe','pipe','pipe']});const ssh=new SshConnector({sshAlias:'devbox',runner:fail});await expect(ssh.exec('read')).rejects.toMatchObject({code:'SSH_PROCESS_ERROR'});await expect(ssh.openLoopbackTunnel(12345)).rejects.toMatchObject({code:'SSH_TUNNEL_FAILED'});await ssh.closeLocal();});
  it('handles stdin failure and stops owned subprocess',async()=>{const ssh=new SshConnector({sshAlias:'devbox',runner:(_f,_a)=>{const c=spawn(process.execPath,['-e','setInterval(()=>{},1000)'],{stdio:['pipe','pipe','pipe']});queueMicrotask(()=>c.stdin.emit('error',new Error('input failed')));return c;}});await expect(ssh.exec('read')).rejects.toMatchObject({code:'SSH_STDIN_ERROR'});await ssh.closeLocal();});
  it('escalates stubborn owned subprocess termination',async()=>{const code="process.on('SIGTERM',()=>{});process.stdout.write('ready');setInterval(()=>{},1000)";const ssh=new SshConnector({sshAlias:'devbox',runner:runner(code)});await expect(ssh.exec('read',{timeoutMs:200})).rejects.toMatchObject({code:'SSH_TIMEOUT'});const closed=new SshConnector({sshAlias:'devbox',runner:runner(code)});const pending=closed.exec('observer');await new Promise(r=>setTimeout(r,100));await closed.closeLocal();expect((await pending).exitCode).toBe(255);await ssh.closeLocal();});
  it('bounds tunnel diagnostics without copying host credentials',async()=>{const ssh=new SshConnector({sshAlias:'devbox',runner:runner("process.stderr.write('x'.repeat(65537));setInterval(()=>{},1000)")});await expect(ssh.openLoopbackTunnel(12345)).rejects.toMatchObject({code:'SSH_OUTPUT_LIMIT'});await ssh.closeLocal();});
});
describe('manual SSH target connector',()=>{
  it('uses only the system ssh binary with strict host checking and explicit manual fields',async()=>{
    let args:string[]=[];
    const ssh=new SshConnector({sshHost:'dev.example.com',sshUser:'alice',sshPort:2222,sshIdentityFile:'~/.ssh/id_ed25519',runner:runner('process.exit(0)',a=>args=a)});
    expect((await ssh.exec('printf safe')).exitCode).toBe(0);
    expect(args).toEqual(['-o','BatchMode=yes','-o','ConnectTimeout=15','-o','StrictHostKeyChecking=yes','-i','~/.ssh/id_ed25519','-p','2222','-l','alice','--','dev.example.com','printf safe']);
    expect(args.join(' ')).not.toMatch(/StrictHostKeyChecking=no|UserKnownHostsFile|PasswordAuthentication|ProxyCommand|IdentityFile/);
    await ssh.closeLocal();
  });
  it('forwards manual target fields through loopback tunnel arguments',async()=>{
    let args:string[]=[];
    const ssh=new SshConnector({sshHost:'10.0.0.5',sshUser:'ops',sshPort:2200,runner:(_file,a)=>{args=a;const forward=a[a.indexOf('-L')+1],port=Number(forward.split(':')[1]);return spawn(process.execPath,['-e',"require('node:net').createServer(s=>s.end()).listen(Number(process.argv[1]),'127.0.0.1')",String(port)],{stdio:['pipe','pipe','pipe']});}});
    const tunnel=await ssh.openLoopbackTunnel(12345);
    expect(args[args.indexOf('-p')+1]).toBe('2200');
    expect(args[args.indexOf('-l')+1]).toBe('ops');
    expect(args.slice(args.indexOf('--'))).toEqual(['--','10.0.0.5']);
    expect(args).toContain('StrictHostKeyChecking=yes');
    await tunnel.close();await ssh.closeLocal();
  });
  it('rejects unsafe or ambiguous manual fields before spawning',()=>{
    for(const bad of [
      {sshHost:'-oProxyCommand=evil'},{sshHost:'user@host'},{sshHost:'host name'},{sshHost:''},
      {sshHost:'dev',sshUser:'-root'},{sshHost:'dev',sshUser:''},{sshHost:'dev',sshPort:0},{sshHost:'dev',sshPort:70000},{sshHost:'dev',sshPort:22.5},
      {sshHost:'dev',sshIdentityFile:''},{sshHost:'dev',sshIdentityFile:'/tmp/key\nHost evil'},{sshHost:'dev',sshIdentityFile:'x'.repeat(1001)},
    ]) expect(()=>new SshConnector(bad as any)).toThrow();
    expect(()=>new SshConnector({} as any)).toThrow();
    expect(()=>createSshConnector({sshHost:'dev.example.com'})).not.toThrow();
  });
  it('keeps the SSH alias as target when discovered metadata is also present',async()=>{
    let args:string[]=[];
    const ssh=new SshConnector({sshAlias:'devbox',sshHost:'dev.example.com',sshUser:'alice',sshPort:2222,runner:runner('process.exit(0)',a=>args=a)});
    await ssh.exec('read');
    expect(args.slice(args.indexOf('--'))).toEqual(['--','devbox','read']);
    expect(args[args.indexOf('-p')+1]).toBe('2222');
    expect(args[args.indexOf('-l')+1]).toBe('alice');
    expect(args).toContain('StrictHostKeyChecking=yes');
    await ssh.closeLocal();
  });
});
describe('standard SSH config discovery',()=>{
  it('reads first-match Host metadata, multiple Includes, globs and tilde paths while skipping wildcard/negated blocks',async()=>{
    const home=await sshHome(),sshDir=join(home,'.ssh');
    await mkdir(join(sshDir,'config.d'),{recursive:true});await mkdir(join(sshDir,'extra'),{recursive:true});
    await writeFile(join(sshDir,'config'),[
      '# standard user configuration','Host dev prod','  HostName %h.example.com','  User alice','  Port 2222',
      'Host *.example.com','  User wildcard','Host !bastion *','  User negated','Host *','  User default',
      'Host beta','  HostName beta.example.com','  User bob',
      'Host dev','  HostName ignored.example.com','  User ignored','  Port 9999',
      'Include config.d/*.conf ~/.ssh/extra/one.conf','Include ~/.ssh/missing/*.conf',
    ].join('\n'));
    await writeFile(join(sshDir,'config.d','a.conf'),['Host gamma','  HostName gamma.example.com','  User carol','  Port 2200'].join('\n'));
    await writeFile(join(sshDir,'extra','one.conf'),['Host delta','  HostName=delta.example.com','  user = dave','  port=2222'].join('\n'));
    expect(discoverSshHosts({homeDir:home})).toEqual({hosts:[
      {alias:'beta',hostName:'beta.example.com',user:'bob'},
      {alias:'delta',hostName:'delta.example.com',user:'dave',port:2222},
      {alias:'dev',hostName:'%h.example.com',user:'alice',port:2222},
      {alias:'gamma',hostName:'gamma.example.com',user:'carol',port:2200},
      {alias:'prod',hostName:'%h.example.com',user:'alice',port:2222},
    ]});
  });
  it('ignores Match blocks and negated aliases, and tolerates a missing config',async()=>{
    const home=await sshHome(),sshDir=join(home,'.ssh');await mkdir(join(sshDir,'config.d'),{recursive:true});
    expect(discoverSshHosts({homeDir:home})).toEqual({hosts:[]});
    await writeFile(join(sshDir,'config'),[
      'Host alpha','  HostName alpha.example','Match host alpha','  User match-user','  HostName match.example',
      'Match all','  Include config.d/ignored.conf',
      'Host beta !beta','  User skipped','Host gamma !other','  User ok','Host invalid-port','  Port 70000',
      'Host blocked !b*','  User blocked','Host mixed *','  HostName mixed.example',
    ].join('\n'));
    await writeFile(join(sshDir,'config.d','ignored.conf'),'Host ignored\n');
    expect(discoverSshHosts({homeDir:home})).toEqual({hosts:[
      {alias:'alpha',hostName:'alpha.example'},
      {alias:'gamma',user:'ok'},
      {alias:'invalid-port'},
      {alias:'mixed',hostName:'mixed.example'},
    ]});
  });
  it('stops Include cycles and depth chains, skips oversized files and never reads key/password files',async()=>{
    const home=await sshHome(),sshDir=join(home,'.ssh');await mkdir(join(sshDir,'config.d'),{recursive:true});
    await writeFile(join(sshDir,'config'),['Include config.d/a.conf','IdentityFile ~/.ssh/id_test','PasswordFile ~/.ssh/password.txt','Include ~/.ssh/*'].join('\n'));
    await writeFile(join(sshDir,'config.d','a.conf'),['Host fromA','  HostName a.example','Include config.d/b.conf'].join('\n'));
    await writeFile(join(sshDir,'config.d','b.conf'),['Host fromB','Include config.d/a.conf'].join('\n'));
    await writeFile(join(sshDir,'id_test'),'Host leakedKey\n  HostName secret.example\n');
    await writeFile(join(sshDir,'password.txt'),'Host leakedPassword\n');
    await writeFile(join(sshDir,'known_hosts'),'Host leakedKnown\n');
    await writeFile(join(sshDir,'random.conf'),'Host fromGlob\n');
    await writeFile(join(sshDir,'huge.conf'),'Host oversized\n'+'# padding\n'.repeat(30000));
    expect(discoverSshHosts({homeDir:home})).toEqual({hosts:[
      {alias:'fromA',hostName:'a.example'},{alias:'fromB'},{alias:'fromGlob'},
    ]});
    const deep=await sshHome(),deepDir=join(deep,'.ssh');await mkdir(join(deepDir,'config.d'),{recursive:true});
    await writeFile(join(deepDir,'config'),'Include config.d/d1.conf\n');
    for(let index=1;index<=10;index++)await writeFile(join(deepDir,'config.d',`d${index}.conf`),`Host depth${index}\nInclude config.d/d${index+1}.conf\n`);
    expect(discoverSshHosts({homeDir:deep}).hosts.map(host=>host.alias)).toEqual(['depth1','depth2','depth3','depth4','depth5','depth6','depth7','depth8']);
  });
  it('handles quoting, escapes, CRLF/BOM, inline comments and invalid ports',async()=>{
    const home=await sshHome(),sshDir=join(home,'.ssh');await mkdir(sshDir,{recursive:true});
    await writeFile(join(sshDir,'config'),'\uFEFFHost\tquoted\r\n  HostName "dev\\.example.com"\r\n  User "alice"\r\n  Port 2222#inline\r\nHost bad-port\r\n  Port abc\r\n');
    expect(discoverSshHosts({homeDir:home})).toEqual({hosts:[
      {alias:'bad-port'},
      {alias:'quoted',hostName:'dev.example.com',user:'alice',port:2222},
    ]});
  });
  it('supports explicit configPath, question/class globs and tilde/relative edge paths',async()=>{
    const home=await sshHome(),sshDir=join(home,'.ssh');await mkdir(join(sshDir,'config.d'),{recursive:true});
    await writeFile(join(sshDir,'config'),['Include ~','Include ~other/config','Include config.d/one?.conf','Include config.d/one[12].conf','Include config.d/[z-a].conf','Include config.d/[broken.conf'].join('\n'));
    await writeFile(join(sshDir,'config.d','one1.conf'),'Host globbed\n');
    await writeFile(join(sshDir,'config.d','one2.conf'),'Host two\n');
    expect(discoverSshHosts({homeDir:home}).hosts.map(host=>host.alias)).toEqual(['globbed','two']);
    await writeFile(join(sshDir,'custom.cfg'),'Host customHost\n');
    expect(discoverSshHosts({homeDir:home,configPath:join(sshDir,'custom.cfg')})).toEqual({hosts:[{alias:'customHost'}]});
    expect(discoverSshHosts({homeDir:home,configPath:'custom.cfg'})).toEqual({hosts:[{alias:'customHost'}]});
    expect(discoverSshHosts({homeDir:home,configPath:'~other/custom.cfg'})).toEqual({hosts:[]});
    await writeFile(join(sshDir,'config'),'Host defaultHost\n');
    vi.stubEnv('HOME',home);
    try {expect(discoverSshHosts()).toEqual({hosts:[{alias:'defaultHost'}]});} finally {vi.unstubAllEnvs();}
  });
});
