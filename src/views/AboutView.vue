<template>
  <div class="about" data-testid="about">
    <p>このサイトではタイムゾーンの一覧と現在時刻を表示しています</p>
    <p>
      タイムゾーンの一覧は、お使いのブラウザが対応している<a
        href="https://www.iana.org/time-zones"
        target="_blank"
        rel="noopener"
        >IANA タイムゾーン</a
      >を表示しています
    </p>
    <p>時刻の計算には JavaScript（Temporal）を使用しており、サマータイムも反映されます</p>
    <p>
      表示される時刻はクライアントシステムの時刻に、タイムゾーンやサマータイムの規則はブラウザのデータに依存します
    </p>
    <p>おおよその現地時間が分かればよい、という用途においては参考にできると思っています</p>
    <p>お気づきの点ありましたら、上の<span>Contact</span>よりお願いします</p>
  </div>
</template>

<style scoped>
p {
  line-height: 2.5;
}
span {
  font-weight: bold;
}
</style>
