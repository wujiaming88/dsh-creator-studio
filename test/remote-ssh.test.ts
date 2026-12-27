import { describe,it,expect } from 'vitest';
import { spawn } from 'node:child_process';
import { Readable } from 'node:stream';
import { SshConnector,createSshConnector,shellQuote,type SshRunner } from '../src/host/remote/ssh';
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
