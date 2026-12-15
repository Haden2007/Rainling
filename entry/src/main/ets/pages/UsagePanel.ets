import { tr } from '../core/Language'
import { BillReport, BillTotal, periods, units } from '../core/Billing'
import { meterReport } from '../core/Meter'

const ink='#302A49'
const hint='#706888'
const violet='#5E47A7'

@Component
export struct UsagePanel {
  @StorageLink('english') english:boolean=false
  @StorageLink('meterRevision') @Watch('refreshBill') revision:number=0
  @StorageLink('meterProblem') problem:boolean=false
  @State period:number=1
  @State open:boolean=false
  @State report:BillReport=new BillReport()
  private tick:number=-1
  private refreshBill():void {this.report=meterReport(this.period)}
  aboutToAppear():void {
    this.refreshBill()
    this.tick=setInterval(()=>this.refreshBill(),60000)
  }
  aboutToDisappear():void {clearInterval(this.tick)}
  @Builder
  metric(label:string,n:number) {
    Column({space:3}){
      Text(tr(label,this.english)).fontColor(hint).fontSize(12)
      Text(units(n)).fontColor(ink).fontWeight(FontWeight.Medium).fontSize(15).maxLines(1).minFontSize(10)
    }.layoutWeight(1).alignItems(HorizontalAlign.Start)
  }
  @Builder
  breakdown(title:string,items:BillTotal[]){
    Text(tr(title,this.english)).fontSize(14).fontWeight(FontWeight.Bold).fontColor(ink)
    ForEach(items,(row:BillTotal)=>{
      Column({space:4}){
        Row({space:8}){
          Text(tr(row.label,this.english)).fontSize(13).fontColor(ink).layoutWeight(1)
          Text(tr(row.money(),this.english)).fontSize(13).fontWeight(FontWeight.Medium).fontColor(violet).constraintSize({maxWidth:'58%'})
        }.width('100%')
        Text(tr(row.detail(),this.english)).fontSize(12).fontColor(hint)
      }.alignItems(HorizontalAlign.Start).width('100%')
    },(row:BillTotal)=>JSON.stringify(row))
  }
  build(){
    Column({space:12}){
      Row({space:6}){
        Column({space:4}){
          Text(tr('API 费用  ·  '+periods[this.period]+'预估',this.english)).fontSize(13).fontColor(hint)
          Text(tr(this.report.total.money(),this.english)).fontSize(21).fontColor(ink).fontWeight(FontWeight.Bold)
          if(this.report.total.calls>0){
            Text(tr(this.report.total.detail(),this.english)).fontColor(hint).fontSize(12)
          }
        }.layoutWeight(1).alignItems(HorizontalAlign.Start)
        Button(tr(this.open?'收起':'查看明细',this.english)).fontSize(13).height(34).padding({left:12,right:12})
          .fontColor(violet).backgroundColor('#F0ECFF').onClick(()=>{this.open=!this.open})
      }.width('100%')
      if(this.problem){Text(tr('本机统计保存异常，数据可能不完整。',this.english)).fontSize(12).fontColor('#9D4252')}
      if(this.open){
        Row({space:4}){
          ForEach(periods,(label:string,i:number)=>{
            Button(tr(label,this.english)).fontSize(14).height(34).layoutWeight(1)
              .fontColor(i===this.period?'#FFFFFF':hint).backgroundColor(i===this.period?violet:'#F6F4FB')
              .onClick(()=>{this.period=i;this.refreshBill()})
          })
        }.width('100%')
        Row(){
          this.metric('输入',this.report.total.input)
          this.metric('其中缓存',this.report.total.cached)
          this.metric('输出',this.report.total.output)
        }.width('100%')
        if(this.report.total.calls>0){
          Divider().color('#EEEAF6')
          this.breakdown('按模型',this.report.models)
          Divider().color('#EEEAF6')
          this.breakdown('按用途',this.report.scenes)
        }else{
          Text(tr('这段时间还没有 API 调用。',this.english)).fontSize(13).fontColor(hint)
        }
        if(this.report.total.noCacheInfo>0){
          Text(tr(this.report.total.noCacheInfo+' 次请求缺少缓存明细。',this.english)).fontSize(12).fontColor('#905235')
        }
        Text(this.english?'DeepSeek and OpenAI costs are estimates. Water555 shows calls and reported tokens only. Check your gateway bill for charges.':'DeepSeek、OpenAI 按标准文本价格预估。Water555 仅统计调用和返回的 Token 用量，实际费用以中转站账单为准。').fontSize(12).fontColor(hint).lineHeight(19)
      }
    }.width('100%').padding(16).backgroundColor('#FFFFFF').borderRadius(20).alignItems(HorizontalAlign.Start)
  }
}
