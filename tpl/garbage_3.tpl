<div class="trashcal">
	{{#if binUri}}<img class="trashcan" src="{{binUri}}" alt="" />{{/if}}
	<div class="trashcal-rows" style="--trash-rows:{{rowCount}}">
		{{#each items as | item |}}
			<div class="{{item.rowClass}} trashcal-row">
				<span class="trashcal-day" style="border-color:{{item.accent}}"><b>{{item.dayNum}}</b><i>{{item.monthShort}}</i></span>
				<span class="trashtype" style="color:{{item.accent}}">{{item.trashType}}</span>
				<span class="trashdate"{{#if item.dateColor}} style="color:{{item.dateColor}}"{{/if}}>{{item.trashDate}}</span>
			</div>
		{{/each}}
	</div>
</div>
