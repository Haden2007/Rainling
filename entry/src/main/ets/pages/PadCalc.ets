import { tr } from '../core/Language'
import { calculate, formulaText, pressKey } from '../core/Arithmetic'
import { refreshPanel } from '../core/Roam'

@Component
export struct PadCalc {
  @StorageLink('english') english:boolean=false
  @StorageLink('formula') formula: string = ''
  @StorageLink('calcHost') host: string = ''
  @State finished: boolean = false
  private press(key: string): void {
    this.formula = pressKey(this.finished && /[0-9.]/.test(key) ? '' : this.formula, key)
    this.finished = key === '=' && /^-?\d/.test(calculate(this.formula))
  }
  private close(): void {
    const floating = this.host === 'float'
    this.host = ''
    if (floating) refreshPanel()
  }

  build() {
    Column({ space: 6 }) {
      Row({ space: 5 }) {
        Text(tr('桌宠计算器',this.english)).fontSize(15).fontWeight(FontWeight.Bold).fontColor('#372B57')
        Blank()
        ForEach(['C','⌫','返回'], (key: string) => {
          Button(tr(key,this.english)).height(32).width(key === '返回' ? 52 : 36).padding(0).fontSize(14)
            .backgroundColor('#EDE7FB').fontColor('#543B94')
            .onClick(() => { if (key === '返回') this.close(); else this.press(key) })
        })
      }.width('100%')
      Column() {
        Text(formulaText(this.formula) || '0').fontSize(15).fontColor('#655E76')
          .maxLines(1).ellipsisMode(EllipsisMode.START).textOverflow({ overflow: TextOverflow.Ellipsis })
        Text(tr(this.formula ? calculate(this.formula) : '0',this.english)).fontSize(24).fontColor('#32274D')
          .maxLines(1).minFontSize(14).maxFontSize(24).fontWeight(FontWeight.Medium)
      }.width('100%').height(60).alignItems(HorizontalAlign.End).padding({ right: 10, left: 8 })
        .justifyContent(FlexAlign.Center).backgroundColor('#F5F2FC').borderRadius(12)
      ForEach(['789/','456*','123-','.0=+'], (row: string) => {
        Row({ space: 6 }) {
          ForEach(row.split(''), (key: string) => {
            Button(formulaText(key)).fontSize(18).layoutWeight(1).height('100%').padding(0)
              .backgroundColor(key === '=' ? '#6551AE' : '+-*/'.includes(key) ? '#E6DCFF' : '#F0EFF8')
              .fontColor(key === '=' ? Color.White : '#3C2D60').onClick(() => this.press(key))
          })
        }.width('100%').layoutWeight(1)
      })
    }.width('100%').height(300).padding(10).borderRadius(20).backgroundColor('#FFFFFF')
  }
}
