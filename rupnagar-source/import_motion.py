"""Read selected numeric movement parameters from the supplied open RPF7 files.
Usage: python import_motion.py /path/to/drive/files
No engine binaries, motion assets or raw archive contents are exported.
"""
import json
import struct
import sys
import zlib
from pathlib import Path
from xml.etree import ElementTree as ET

def key(name):
    h=0
    for c in name.encode():
        h=((h+c)*1025)&0xffffffff
        h ^= h>>6
    h=h*9 & 0xffffffff
    h ^= h>>11
    return h*32769 & 0xffffffff

def read_archive(path, wanted):
    data=path.read_bytes()
    magic,count,length,encoding=struct.unpack_from('<4I',data)
    if magic!=0x52504637 or encoding not in (0,0x4e45504f):
        raise ValueError('Expected open RPF7')
    start=16*(count+1)
    names=data[start:start+length]
    result={}
    for offset in range(16,start,16):
        rec=data[offset:offset+16]
        name=names[int.from_bytes(rec[:2],'little'):].split(b'\0',1)[0].decode()
        if name not in wanted: continue
        packed=int.from_bytes(rec[2:5],'little')
        pos=int.from_bytes(rec[5:8],'little')*512
        size=int.from_bytes(rec[8:12],'little')
        blob=data[pos:pos+(packed or size)]
        raw=zlib.decompress(blob,-15) if packed else blob
        if len(raw)!=size: raise ValueError(name)
        result[name]=raw
    return result

class Tuning:
    def __init__(self,data):
        self.data=data
        sections={}
        i=0
        while i<len(data):
            tag,n=struct.unpack_from('>4sI',data,i)
            if n<8 or i+n>len(data): raise ValueError('Malformed PSO section')
            sections[tag]=i
            i+=n
        s=sections[b'PSCH']
        self.schema={}
        for j in range(self.number('I',s+8)):
            k,rel=struct.unpack_from('>II',data,s+12+j*8)
            base=s+rel
            typ,_,count,size=struct.unpack_from('>BBHI',data,base)
            if typ: continue
            self.schema[k]=(size,{})
            for x in range(count):
                h,t,_,d,_=struct.unpack_from('>IBBHI',data,base+12+x*12)
                self.schema[k][1][h]=(t,d)
        m=sections[b'PMAP']
        self.blocks=dict(struct.unpack_from('>II',data,m+16+j*16)
                         for j in range(self.number('H',m+12)))

    def number(self,fmt,at):
        return struct.unpack_from('>'+fmt,self.data,at)[0]

    def fields(self,group,names,offset=None):
        if offset is None: offset=self.blocks[key(group)]
        result={}
        for name in names.split():
            kind,delta=self.schema[key(group)][1][key(name)]
            if kind!=7: raise ValueError(name)
            result[name]=round(self.number('f',offset+delta),6)
        return result

    def normal(self,group):
        start=self.blocks[key(group)]
        length,fields=self.schema[key(group)]
        array=start+fields[key('MovingVarsSet')][1]
        stride,items=self.schema[key(group+'__sMovingVarsSet')]
        for base in range(array,start+length,stride):
            if self.number('I',base+items[key('Name')][1])==key('normal'):
                return base+items[key('Standard')][1]
        raise ValueError('No normal movement set')

def extract(folder):
    common=read_archive(folder/'common.rpf',{'pedbounds.xml','motiontaskdata.meta'})
    binary=read_archive(folder/'x64a.rpf',{'motiontasks.ymt','movementtasks.ymt','physicstasks.ymt','defaulttasks.ymt'})
    human='CTaskHumanLocomotion__Tunables'
    motion=Tuning(binary['motiontasks.ymt'])
    fields=motion.fields(human,'Player_MBRAcceleration Player_MBRDeceleration FastWalkRateMin FastWalkRateMax SlowRunRateMin SlowRunRateMax FastRunRateMin FastRunRateMax Turn180ActivationAngle Turn180ConsistentAngleTolerance IdleHeadingLerpRate Player_IdleTurnRate')
    fields.update(motion.fields(human+'__sMovingVars','MovingDirectionSmoothingAngleMin MovingDirectionSmoothingAngleMax MovingDirectionSmoothingRateMin MovingDirectionSmoothingRateMaxWalk MovingDirectionSmoothingRateMaxRun MovingDirectionSmoothingRateAccelerationMin MovingDirectionSmoothingRateAccelerationMax',motion.normal(human)))
    fields.update(Tuning(binary['defaulttasks.ymt']).fields('CTaskPlayerOnFoot__Tunables','DeadZoneStickNorm'))
    movement=Tuning(binary['movementtasks.ymt'])
    fields.update(movement.fields('CTaskFall__Tunables','InAirHeadingRate InAirMovementRate InAirMovementApproachRate LandRollHeight LandRollHeightFromJump'))
    fields.update(Tuning(binary['physicstasks.ymt']).fields('CTaskNMHighFall__Tunables','VelocityZThresholdForHighHighFall VelocityZThresholdForSuperHighFall'))
    for file,query,keys in [
        ('pedbounds.xml',".//Item[Name='STANDARD_PLAYER_MALE']", 'Mass Radius RadiusRunning RadiusGrowSpeed ProbeRadius RadiusFPSHeadBlocker GroundOffsetExtend'),
        ('motiontaskdata.meta',".//Item[Name='Player_Zero']/onFoot",'WalkTurnRate RunTurnRate SprintTurnRate')]:
        node=ET.fromstring(common[file]).find(query)
        for name in keys.split(): fields[name]=float(node.find(name).get('value'))
    return fields

if __name__=='__main__':
    Path('player/drive-tuning.json').write_text(json.dumps(extract(Path(sys.argv[1])),indent=2)+'\n')
