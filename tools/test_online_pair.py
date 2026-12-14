#!/usr/bin/env python3
"""Two to four actual AVR CUzeBox cores, production ESP adapter and local TLS/UDP Room.
Only the Room's identity-service authorization uses its existing test hook.
Certificates are temporary and no public service is contacted.
"""
import argparse
import os
from pathlib import Path
import re
import socket
import subprocess
import sys
import tempfile
import time
from emulator_smoke import build, ROOT

def verify_logs(output,players,codes):
    hashes=[]; masks=[]; hosts=0
    for i in range(players):
        text=(output/f'console{i+1}.log').read_text();print(text,end='')
        masks.extend(map(int,re.findall(r'PASS .*mask=(\d+)',text)))
        hosts+=len(re.findall(r'PASS .*host_course=1',text))
        hashes.append(re.findall(r'PASS online=1 .*play=1 .*hash=([0-9a-f]+) .*bad_r1=0 bad_video=0',text))
    if (any(codes) or any(h!=hashes[0] for h in hashes) or len(hashes[0])!=1
            or set(masks)!={1<<i for i in range(players)} or hosts!=1):
        raise SystemExit(f'Online match failed: exits={codes}, hashes={hashes}, masks={masks}, hosts={hosts}')
    print(f'PASS {players} CUzeBox instances: real online matchmaking, host setup and 200 racing grants with identical state')
    print(f'Logs: {output}')

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--emulator-root',type=Path,required=True)
    parser.add_argument('--uzenet-root',type=Path,required=True)
    parser.add_argument('--players',type=int,choices=(2,3,4),default=2)
    parser.add_argument('--output',type=Path)
    
    args=parser.parse_args()
    args.output=(args.output or ROOT/('default/online-test' if args.players==2 else f'default/online-test-{args.players}p')).resolve()
    args.output.mkdir(parents=True,exist_ok=True)
    firmware=args.uzenet_root.resolve()/'custom-firmware'
    sys.path.insert(0,str(firmware/'tests'))
    from test_relay_e2e import run, cert
    with tempfile.TemporaryDirectory(prefix='bone-online-') as folder:
        work=Path(folder); ca,key=cert(work,'localhost'); devices=[cert(work,'console'+str(i)) for i in range(args.players)]
        with socket.socket() as probe:
            probe.bind(('127.0.0.1',0));port=probe.getsockname()[1]
        room=work/'room'
        run('cc','-std=gnu11','-O2','-pthread',f'-DPORT={port}',f'-DUDP_PORT={port}',
            '-DUZENET_TEST_IDENTITY_UID=1','-DUZENET_TEST_IDENTITY_PERMISSIONS=96',
            f'-DCERT_FILE="{ca}"',f'-DKEY_FILE="{key}"','-o',room,
            args.uzenet_root/'uzenet-room/uzenet-room-server.c',
            args.uzenet_root/'uzenet-identity/uzenet-identity-client.c','-lssl','-lcrypto')
        exe=build(args.emulator_root.resolve(),work,ROOT/'default/BoneShakers.elf',online=True)
        procs=[];logs=[]
        with (args.output/'room.log').open('w') as roomlog:
            server=subprocess.Popen([str(room)],stdout=roomlog,stderr=roomlog,
                env=dict(os.environ,UZENET_UN_RELAY_IPV4='127.0.0.1'),cwd=work)
            try:
                time.sleep(.3)
                for i,(crt,private) in enumerate(devices):
                    log=(args.output/f'console{i+1}.log').open('w');logs.append(log)
                    env=dict(os.environ,BONE_CA=str(ca),BONE_CERT=str(crt),BONE_KEY=str(private),BONE_PORT=str(port),BONE_PLAYERS=str(args.players))
                    procs.append(subprocess.Popen([str(exe),str(ROOT/'default/BoneShakers.hex'),f'console{i+1}'],stdout=log,stderr=subprocess.STDOUT,env=env,cwd=work))
                codes=[p.wait(timeout=125) for p in procs]
            finally:
                for p in procs+[server]:
                    if p.poll() is None:p.kill()
                    p.wait()
                for log in logs:log.close()
        verify_logs(args.output,args.players,codes)

if __name__=='__main__':main()
