/* Exercise the real adapter and UART-v4 C transport without ESP hardware. */
#include <assert.h>
#include <stdint.h>
#include <stdio.h>
#include <string.h>
#include "../BoneNet.c"

NetworkWorkspace Network_workspace;
static uint16_t clock_fields;
static uint8_t incoming[512];
static unsigned head,tail;
static UnRx command;
static uint8_t cached[24],cached_n,last_tag,last_op;
static uint8_t peers,seat,drops,malformed,error_reply,stall,caps_sent;
static uint16_t waits;
static unsigned grants,requests,retries,cancels;
static uint16_t latched;
static uint8_t have_latched;

uint16_t GetVsyncCounter(void){return clock_fields;}
void InitUartRxBuffer(void){head=tail=0;caps_sent=0;}
void InitUartTxBuffer(void){}
uint8_t UartUnreadCount(void){return (uint8_t)(tail-head);}
void un_put(uint8_t b){assert(tail-head<sizeof incoming);incoming[tail++%sizeof incoming]=b;}
void um_drive(uint8_t low){(void)low;}
uint8_t um_pin(void){return net.serial.phase!=UM_LOW_ACK;}
static void caps(void){
    if(net.serial.phase==UM_ENTRY && !caps_sent){
        const uint8_t payload[10]={'U','N',4,2,0xe5,0,0,7,6,40};
        assert(un_send(0x80,payload,sizeof payload));caps_sent=1;
    }
}
int16_t UartReadChar(void){
    caps();if(head==tail)return -1;
    return incoming[head++%sizeof incoming];
}
void WaitVsync(int count){clock_fields+=(uint16_t)count;}
int8_t UartSendChar(uint8_t byte){
    uint8_t n=un_receive(&command,byte);if(!n)return 0;
    const uint8_t *p=command.data;
    if(p[0]==UN_CANCEL){
        assert(n==1);uint8_t done=1;assert(un_send(UN_CANCEL_REPLY,&done,1));
        cancels++;return 0;
    }
    assert(p[0]==UM_REQUEST);requests++;
    if(p[1]==last_tag){
        assert(p[2]==last_op);retries++;
        if(!stall)assert(un_send(UM_REPLY,cached,cached_n));
        return 0;
    }
    assert(p[1]==(uint8_t)(last_tag+1));last_tag=p[1];last_op=p[2];
    cached[0]=last_tag;cached[1]=UM_OK;cached_n=2;
    if(p[2]==UM_START){
        assert(n==24 && !memcmp(p+3,"BONESHK1",8));
        uint32_t compat;memcpy(&compat,p+11,4);assert(compat==BONE_NET_COMPAT);
        assert(p[19]==1 && p[20]==peers && p[21]==0xc2 && !p[22] && !p[23]);
        cached[2]=(uint8_t)(1u<<seat);cached[3]=(uint8_t)((1u<<peers)-1u);
        cached[4]=malformed?1:2;memset(cached+5,0x3a,4);cached_n=malformed==2?2:9;
    }else if(p[2]==UM_EXCHANGE){
        assert(n==5);
        uint16_t value=(uint16_t)p[3]|((uint16_t)p[4]<<8);
        if(!have_latched){latched=value;have_latched=1;}else assert(value==latched);
        if(error_reply){cached[1]=UM_ERROR;cached[2]=4;cached_n=3;}
        else if(waits){waits--;cached[1]=0;}
        else{
            for(uint8_t i=0;i<peers;i++){
                uint16_t pad=i==seat?value:(uint16_t)(0x7d7e + i);
                cached[2+i*2]=(uint8_t)pad;cached[3+i*2]=(uint8_t)(pad>>8);
            }
            cached_n=(uint8_t)(2+peers*2);grants++;have_latched=0;
        }
    }else assert(0);
    if(drops && p[2]==UM_EXCHANGE){drops--;return 0;}
    if(!stall)assert(un_send(UM_REPLY,cached,cached_n));
    return 0;
}
static void advance(void){clock_fields++;BoneNet_Service();}
static void reset(uint8_t count,uint8_t player){
    memset(&Network_workspace,0,sizeof Network_workspace);
    memset(&command,0,sizeof command);
    um_session_reusable=0;clock_fields=0;head=tail=0;
    peers=count;seat=player;waits=drops=malformed=error_reply=stall=caps_sent=0;
    cached_n=last_tag=last_op=0;grants=requests=retries=cancels=0;have_latched=0;
}
static void matched(void){
    BoneNet_Start(peers);
    for(unsigned i=0;i<200 && BoneNet_Status()==BONE_NET_CONNECTING;i++)advance();
    assert(BoneNet_Status()==BONE_NET_MATCHED);
    assert(BoneNet_LocalPlayer()==seat && BoneNet_HumanMask()==(1u<<peers)-1u);
}
static void exchange(uint16_t value,uint16_t out[4]){
    for(unsigned i=0;i<500;i++){
        if(BoneNet_Exchange(i?0xffff:value,out))return;
        advance();
    }
    assert(0);
}
int main(void){
    for(uint8_t players=2;players<=4;players++)for(uint8_t player=0;player<players;player++){
        reset(players,player);matched();
        uint16_t out[4]={0};waits=2;drops=1;
        exchange(0xa571,out);
        assert(grants==1 && retries==1 && latched==0xa571);
        for(uint8_t i=0;i<4;i++)assert(out[i]==(i>=players?0:i==player?0xa571:0x7d7e + i));
        exchange(0x100,out);assert(out[player]==0x100 && grants==2);
        BoneNet_Stop();assert(BoneNet_Status()==BONE_NET_OFF && cancels==1 && um_session_reusable);
        /* An acknowledged cancel rejoins without repeating PA7 entry. */
        last_tag=last_op=0;memset(&command,0,sizeof command);
        BoneNet_Start(players);assert(net.serial.phase==UM_READY);
        for(unsigned i=0;i<50 && BoneNet_Status()==BONE_NET_CONNECTING;i++)advance();
        assert(BoneNet_Status()==BONE_NET_MATCHED);BoneNet_Stop();
    }
    reset(2,0);malformed=1;BoneNet_Start(2);
    for(unsigned i=0;i<200 && BoneNet_Status()!=BONE_NET_ERROR;i++)advance();
    assert(BoneNet_Error()==BONE_NET_ERR_PROTOCOL);BoneNet_Stop();
    reset(2,0);malformed=2;BoneNet_Start(2);
    for(unsigned i=0;i<200 && BoneNet_Status()!=BONE_NET_ERROR;i++)advance();
    assert(BoneNet_Error()==BONE_NET_ERR_PROTOCOL);BoneNet_Stop();
    reset(2,0);matched();error_reply=1;uint16_t out[4];
    BoneNet_Exchange(1,out);
    for(unsigned i=0;i<100 && BoneNet_Status()!=BONE_NET_ERROR;i++)advance();
    assert(BoneNet_Error()==BONE_NET_ERR_BACKEND);BoneNet_Stop();
    reset(2,0);matched();stall=1;BoneNet_Exchange(0x2345,out);
    for(unsigned i=0;i<500;i++)advance();
    assert(BoneNet_Status()==BONE_NET_MATCHED); /* Host is still browsing. */
    stall=0;
    for(unsigned i=0;i<30 && !net.ready;i++)advance();
    assert(net.ready && grants==1);
    for(unsigned i=0;i<50;i++)advance(); /* Render/menu service cannot consume. */
    assert(BoneNet_Exchange(0xffff,out) && out[0]==0x2345 && grants==1);
    BoneNet_Stop();
    reset(2,0);matched();exchange(0x200,out);
    /* Timeout spans WAIT responses and retries, including clock rollover. */
    clock_fields=3800;waits=1000;BoneNet_Exchange(3,out);
    for(unsigned i=0;i<500 && BoneNet_Status()!=BONE_NET_ERROR;i++)advance();
    assert(BoneNet_Error()==BONE_NET_ERR_TIMEOUT);BoneNet_Stop();
    reset(2,0);BoneNet_Start(1);assert(BoneNet_Error()==BONE_NET_ERR_PROTOCOL);
    puts("PASS BoneNet: 2/3/4-player slots, escaped bytes, setup, immutable WAIT sampling, lost-reply retry, quit bit, cancel/rejoin, malformed match, backend error, timeout and wrap");
}
