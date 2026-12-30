import { Navigation, Script, VStack, HStack, Text, Button, ProgressView, ScrollView, useState } from "scripting"

type Cook = { step: number, target: number }
const initial: Cook = { step: 0, target: 203 }
let restored = initial
let path = ""
let status = "iCloud unavailable · Changes won't be saved"

async function restore() {
  try {
    if (!FileManager.isiCloudEnabled) return
    const file = FileManager.iCloudDocumentsDirectory + "/PitWatch-demo.json"
    if (FileManager.existsSync(file) || FileManager.isFileStoredIniCloud(file)) {
      if (!FileManager.isiCloudFileDownloaded(file) &&
          !await FileManager.downloadFileFromiCloud(file)) throw Error()
      const data = JSON.parse(FileManager.readAsStringSync(file))
      if (!Number.isInteger(data.step) || data.step < 0 || data.step > 11 ||
          ![188,193,198,203].includes(data.target)) throw Error()
      restored = {step: data.step, target: data.target}
      status = "Restored from iCloud Drive"
    } else {
      status = "Ready to save to iCloud Drive"
    }
    path = file
  } catch {
    status = "Couldn’t load iCloud file · Saving paused"
  }
}

function PitWatch() {
  const [{step,target}, setCook] = useState(restored)
  const [notice, setNotice] = useState(status)
  function update(next: Cook) {
    setCook(next)
    if (!path) return
    try {
      FileManager.writeAsStringSync(path, JSON.stringify(next))
      setNotice("Saved to iCloud Drive")
    } catch {
      setNotice("Save failed · Changes only in memory")
    }
  }
  const readings = [146,155,162,165,165,166,170,179,188,195,201,205]
  const meat = readings[step]
  const pit = [224,228,226,223,222,225,228,224,226,227,225,224][step]
  const done = meat >= target
  return <ScrollView>
    <VStack spacing={18} padding={true}>
      <Text font="caption" fontWeight="bold" foregroundStyle="orange">PIT WATCH   /   SIMULATION</Text>
      <Text font="title" fontWeight="bold">Brisket</Text>
      <Text foregroundStyle="secondary">{`Cook time  ·  ${4+Math.floor(step/2)}h ${step%2 ? '30' : '00'}m`}</Text>
      <HStack spacing={36}>
        <VStack>
          <Text font="caption">PROBE</Text>
          <Text font="largeTitle" fontWeight="bold" foregroundStyle="orange">{meat+"°F"}</Text>
        </VStack>
        <VStack>
          <Text font="caption">PIT</Text>
          <Text font="largeTitle" fontWeight="bold">{pit+"°F"}</Text>
        </VStack>
      </HStack>
      <ProgressView value={Math.min(meat-146,target-146)} total={target-146} progressViewStyle="linear" tint="orange" />
      <Text font="headline">{done ? "Target reached" : (step>=3 && step<=5 ? "The stall  ·  " : "")+(target-meat)+"°F to go"}</Text>
      <HStack spacing={16}>
        <Button title="−5°" buttonStyle="bordered" disabled={target<=188} action={()=>update({step,target:target-5})} />
        <Text fontWeight="semibold">{"Target "+target+"°F"}</Text>
        <Button title="+5°" buttonStyle="bordered" disabled={target>=203} action={()=>update({step,target:target+5})} />
      </HStack>
      <Button title="Skip ahead 30 min" buttonStyle="borderedProminent" tint="orange" disabled={done} action={()=>update({step:step+1,target})} />
      <Button title="Restart demo" action={()=>update(initial)} />
      <Text font="caption" foregroundStyle="secondary">{notice}</Text>
      <Text font="footnote" foregroundStyle="secondary">Sample readings only. No grill connected.</Text>
    </VStack>
  </ScrollView>
}
restore().then(()=>Navigation.present(<PitWatch />)).then(()=>Script.exit())
