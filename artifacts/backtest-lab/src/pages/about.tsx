import { Layout } from "@/components/layout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function About() {
  return (
    <Layout>
      <div className="container max-w-4xl py-12 px-4 md:px-8 space-y-8">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Backtest Lab 소개</h1>
          <p className="text-muted-foreground mt-2 text-lg">
            주식과 ETF의 과거 성과를 분석하고 비교하기 위한 도구입니다.
          </p>
        </div>

        <div className="grid gap-8 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>계산 방식</CardTitle>
              <CardDescription>수치를 어떻게 계산하는지 설명합니다</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 text-sm leading-relaxed">
              <p>
                <strong>데이터 출처:</strong> 과거 가격 데이터는 야후 파이낸스에서 가져옵니다. 가능한 경우 액면분할과 배당이 반영된 수정 종가(adjusted close)를 사용합니다.
              </p>
              <p>
                <strong>초기 투자금:</strong> 시작일 종가 기준으로 가상의 초기 투자(예: $10,000)가 이루어졌다고 가정합니다. 거래 수수료, 세금, 슬리피지는 반영되지 않습니다.
              </p>
              <p>
                <strong>정규화:</strong> 비교를 쉽게 하기 위해 모든 자산곡선은 동일한 초기 금액에서 시작하며, 과거 가격 비율에 맞춰 환산됩니다.
              </p>
              <p>
                <strong>포트폴리오 리밸런싱:</strong> 포트폴리오 모드에서 리밸런싱 주기를 선택하면, 각 주기 시작일에 현재 평가금액을 기준으로 목표 비중에 맞게 다시 분배합니다.
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>지표 용어집</CardTitle>
              <CardDescription>주요 통계 지표 정의</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 text-sm leading-relaxed">
              <p>
                <strong>CAGR (연평균 성장률):</strong> 시작에서 끝까지 일정한 속도로 성장했다고 가정했을 때의 연 환산 수익률입니다.
              </p>
              <p>
                <strong>변동성:</strong> 일간 수익률의 연환산 표준편차로, 가격 변동의 폭을 나타냅니다.
              </p>
              <p>
                <strong>샤프 지수:</strong> 위험 대비 수익률을 측정하는 지표입니다. 단순화를 위해 무위험 수익률을 0%로 가정합니다.
              </p>
              <p>
                <strong>최대 낙폭 (MDD):</strong> 기간 중 고점 대비 가장 크게 하락한 폭을 백분율로 표시한 값입니다.
              </p>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>유의 사항</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-sm text-muted-foreground">
            <ul className="list-disc pl-5 space-y-2">
              <li>과거 성과가 미래 성과를 보장하지 않습니다. 본 도구는 학습과 분석 목적으로만 사용해 주세요.</li>
              <li>데이터는 야후 파이낸스에서 제공합니다. 매우 오래된 종목이나 상장폐지된 종목은 데이터가 없을 수 있습니다.</li>
              <li>주말과 공휴일 등 비거래일은 계산에서 제외됩니다.</li>
              <li>실제 투자 결정을 내리기 전에는 반드시 증권사 공식 자료와 교차 확인하세요.</li>
              <li>한국 종목은 야후 파이낸스 형식으로 입력해 주세요. 예: <code>005930.KS</code> (삼성전자), <code>035720.KS</code> (카카오).</li>
            </ul>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}
