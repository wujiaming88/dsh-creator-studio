import { readFile, mkdtemp, rm } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
describe('exact Host-only runtime package', () => {
  it('ships verified Host bytes and required public authentication dependencies without Client or SSH plugin', async () => {
    const root=process.cwd(),dir=await mkdtemp(path.join(tmpdir(),'creator-studio-runtime-package-'));
    try{
      const archive=path.join(root,'dist/remote-runtime.tgz');
      const manifest=JSON.parse(await readFile(path.join(root,'dist/remote-runtime-manifest.json'),'utf8'));
      expect(createHash('sha256').update(await readFile(archive)).digest('hex')).toBe(manifest.archiveHash);
      expect(manifest).toMatchObject({version:'0.28.0',protocol:1,nodeVersion:'24.22.3',dshVersion:'0.4.0-rc.1'});
      await promisify(execFile)('tar',['-xzf',archive,'-C',dir]);
      const pkg=JSON.parse(await readFile(path.join(dir,'package/package.json'),'utf8'));
      expect(pkg.name).toBe('@wujiaming88/dsh-creator-studio-runtime');expect(pkg.version).toBe('0.28.0');
      expect(pkg.dsh.client).toBeUndefined();expect(Object.keys(pkg.dependencies).sort()).toEqual(['better-sqlite3','ws','yaml']);
      expect(pkg.engines).toMatchObject({node:'^24.22.3 || >=26.13.1',dsh:'^0.4.0-rc.1'});
      const wrapper=await readFile(path.join(dir,'package/index.js'),'utf8');
      expect(wrapper).toContain('runtimeOnly: true');expect(wrapper).toContain('connection:authentication');expect(wrapper).toContain("'connection'");for(const service of ['sessionController','agents','agentPresets'])expect(wrapper).toContain("'"+service+"'");
      const host=await readFile(path.join(dir,'package/host.js'));
      expect(createHash('sha256').update(host).digest('hex')).toBe(manifest.hostHash);
      expect(host.equals(await readFile(path.join(root,'dist/index.js')))).toBe(true);
      expect(await readFile(path.join(dir,'package/cordis.patch.yml'),'utf8')).toContain('id: creator-studio-runtime');
    }finally{await rm(dir,{recursive:true,force:true});}
  });
});
