@Component
export struct SwingSeat {
  @Prop side:number=108
  @Builder
  rig(paint:string,weight:number){
    Polyline().width(this.side).height(this.side)
      .points([[this.side*.416,0],[this.side*.29,this.side*.735],[this.side*.71,this.side*.735],[this.side*.584,0]])
      .fill(Color.Transparent).stroke(paint).strokeWidth(this.side*weight)
  }
  build(){
    Stack(){
      this.rig('#543666',.028)
      this.rig('#FFDC91',.014)
    }.width(this.side).height(this.side).hitTestBehavior(HitTestMode.None)
  }
}
