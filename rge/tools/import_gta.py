"""Extract supported tuning fields from locally supplied XML/META files."""
import argparse
import hashlib
import json
import math
from pathlib import Path
import xml.etree.ElementTree as ET

def record(path, selector):
    raw = path.read_bytes()
    node = next((item for item in ET.fromstring(raw).iter('Item')
                 if item.findtext('Name') == selector), None)
    if node is None:
        raise ValueError(f'{path}: record {selector} absent')
    return node, hashlib.sha256(raw).hexdigest()

def number(node, field, low, high):
    element = node.find(field)
    if element is None or 'value' not in element.attrib:
        raise ValueError(f'Missing numeric field: {field}')
    value = float(element.attrib['value'].rstrip('fF'))
    if not math.isfinite(value) or not low <= value <= high:
        raise ValueError(f'{field} outside supported range: {value}')
    return value

def convert(data):
    bounds, bounds_hash = record(data / 'pedbounds.xml', 'STANDARD_MALE')
    sight, sight_hash = record(data / 'pedperception.meta', 'DEFAULT_PERCEPTION')
    return {
        'schemaVersion': 1,
        'sourceSha256': {'pedbounds.xml': bounds_hash, 'pedperception.meta': sight_hash},
        'massKg': number(bounds, 'Mass', 1, 400),
        'perception': {
            'sightM': number(sight, 'SeeingRange', 0, 1000),
            'peripheralM': number(sight, 'SeeingRangePeripheral', 0, 1000),
            'minAzimuthDeg': number(sight, 'VisualFieldMinAzimuthAngle', -180, 180),
            'maxAzimuthDeg': number(sight, 'VisualFieldMaxAzimuthAngle', -180, 180),
        },
    }

if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('data', type=Path)
    parser.add_argument('output', type=Path)
    args = parser.parse_args()
    args.output.write_text(json.dumps(convert(args.data), indent=2) + '\n')
