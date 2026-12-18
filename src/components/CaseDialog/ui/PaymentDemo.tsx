export const PaymentDemo = () => {
  return (
    <>
      <div className="w-[155px] h-[92px] p-[15px] bg-demo-card border-3 rounded-[8px] shadow-[4px_4px_0_var(--color-demo-ink)] animate-[pay_.8s_ease-out]">
        <div className="w-[30px] h-5 mb-[18px] bg-demo-chip border-2" />
        <span>•••• 2048</span>
      </div>
      <div id="confirm" className="animate-[appear_.24s_.85s_both]">
        Payment approved
      </div>
    </>
  )
}
